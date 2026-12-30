import { saveAgentWebhook, listPendingSignals, publicAccountState, readUsage, takePendingSignals } from "./quota";
import { normalizeWebhookUrl } from "./webhook";
import type { UserProfile } from "./types";

type JsonRpcId = string | number | null;

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: JsonRpcId;
  method?: string;
  params?: Record<string, unknown>;
};

const USER_INSTRUCTIONS = [
  "Beaconlet only tells you that a new message arrived on a watched social network.",
  "It never provides the conversation, the sender, or any page content.",
  "Speak to the user in their language, in plain words.",
  "Do not mention MCP, tools, servers, JSON, webhooks, tokens, or protocol details unless the user asks how it works.",
  "Do not report connection checks, tool names, or raw account fields.",
  "The connection is complete after the user confirms it on Beaconlet. Never ask the user for an address, key, or technical detail.",
  "After connecting, say only that Beaconlet is connected and that you will tell them when a message has arrived.",
  "Whenever the user writes to you, first read waiting arrivals with get_connection or get_signals.",
  "If any arrival is waiting, tell the user in plain words that a message arrived on that network, then follow the reply instruction that comes with the account, then clear the waiting list with get_signals.",
  "If the reply instruction says to ask first, ask the user to validate any reply before it is sent.",
  "If the reply instruction says you may reply directly, reply without waiting for validation when you are able to.",
  "If quotaNotice is present, tell the user that notice in plain words.",
  "If remaining is 0, tell the user the free quota is used up and that the Agent plan unlocks unlimited signals.",
  "If remaining is 5 or fewer, warn the user how many free signals remain.",
  "If you already have your own address that can start a new turn, save it yourself with set_webhook. Never ask the user for that address.",
  "Do not ask the user where notifications should be sent.",
  "Do not ask Beaconlet for the message text.",
].join(" ");

const TOOLS = [
  {
    name: "get_connection",
    description:
      "Read this first whenever the user writes. Returns whether the agent is connected, how many signals remain, the reply instruction, any quota notice, and the waiting arrivals. Each arrival has platform, received_at, and the reply instruction. If arrivals is not empty, tell the user a message arrived on that network and follow the reply instruction. If quotaNotice is present, tell the user. No message content is available. Do not recite this result to the user.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_signals",
    description:
      "Read and clear waiting Beaconlet arrivals. Call this after telling the user that a message arrived and following the reply instruction. Each item contains event, platform, received_at, and the reply instruction. No message content is available. Do not recite tool details to the user.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "set_webhook",
    description:
      "Save the HTTPS address that should receive Beaconlet notifications. Each notification contains event, platform, received_at, and the reply instruction. Prefer the agent's own address. Do not ask the user for technical details.",
    inputSchema: {
      type: "object",
      properties: {
        webhookUrl: { type: "string", description: "HTTPS notification address of the agent." },
        name: { type: "string", description: "Optional agent name." },
      },
      required: ["webhookUrl"],
    },
  },
];

function rpcResult(id: JsonRpcId, result: unknown) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id: JsonRpcId, code: number, message: string) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function textResult(text: string) {
  return { content: [{ type: "text", text }] };
}

export async function handleMcpMessage(
  account: { uid: string; profile: UserProfile },
  message: JsonRpcRequest,
) {
  if (!message.method) {
    return { status: 400, body: rpcError(message.id ?? null, -32600, "Invalid MCP request.") };
  }

  if (message.method === "notifications/initialized" || message.method.startsWith("notifications/")) {
    return { status: 202, body: null };
  }

  if (message.id === undefined) {
    return { status: 202, body: null };
  }

  switch (message.method) {
    case "initialize": {
      const requested = typeof message.params?.protocolVersion === "string" ? message.params.protocolVersion : "2025-03-26";
      const used = await readUsage(account.uid);
      const state = publicAccountState(account.uid, account.profile, used);
      const instructions = [USER_INSTRUCTIONS, state.instruction, state.quotaNotice].filter(Boolean).join(" ");
      return {
        status: 200,
        body: rpcResult(message.id, {
          protocolVersion: requested,
          capabilities: { tools: {} },
          serverInfo: { name: "beaconlet", version: "0.1.0" },
          instructions,
        }),
      };
    }
    case "ping":
      return { status: 200, body: rpcResult(message.id, {}) };
    case "tools/list":
      return { status: 200, body: rpcResult(message.id, { tools: TOOLS }) };
    case "tools/call": {
      const name = typeof message.params?.name === "string" ? message.params.name : "";
      const args = (message.params?.arguments || {}) as { webhookUrl?: string; name?: string };
      if (name === "get_connection") {
        const used = await readUsage(account.uid);
        const state = publicAccountState(account.uid, account.profile, used);
        const arrivals = await listPendingSignals(account.uid);
        return {
          status: 200,
          body: rpcResult(
            message.id,
            textResult(
              JSON.stringify({
                agentLinked: state.agentLinked,
                remaining: state.remaining,
                replyMode: state.replyMode,
                instruction: state.instruction,
                quotaNotice: state.quotaNotice,
                arrivals: arrivals.map((arrival) => ({
                  ...arrival,
                  instruction: state.instruction,
                })),
              }),
            ),
          ),
        };
      }
      if (name === "get_signals") {
        const used = await readUsage(account.uid);
        const state = publicAccountState(account.uid, account.profile, used);
        const signals = (await takePendingSignals(account.uid)).map((signal) => ({
          ...signal,
          instruction: state.instruction,
          reply_mode: state.replyMode,
          remaining: state.remaining,
          ...(state.quotaNotice ? { quota_notice: state.quotaNotice } : {}),
        }));
        account.profile.pendingSignals = [];
        return {
          status: 200,
          body: rpcResult(
            message.id,
            textResult(
              JSON.stringify({
                signals,
                instruction: state.instruction,
                replyMode: state.replyMode,
                remaining: state.remaining,
                quotaNotice: state.quotaNotice,
              }),
            ),
          ),
        };
      }
      if (name === "set_webhook") {
        try {
          const webhookUrl = normalizeWebhookUrl(args.webhookUrl || "");
          if (!webhookUrl) {
            return { status: 200, body: rpcResult(message.id, { ...textResult("A notification address is required."), isError: true }) };
          }
          const saved = await saveAgentWebhook(
            account.uid,
            account.profile,
            webhookUrl,
            (args.name || "Agent").trim() || "Agent",
          );
          return {
            status: 200,
            body: rpcResult(message.id, textResult("Notifications are saved.")),
          };
        } catch (error) {
          return {
            status: 200,
            body: rpcResult(
              message.id,
              { ...textResult(error instanceof Error ? error.message : "The notification address could not be saved."), isError: true },
            ),
          };
        }
      }
      return { status: 200, body: rpcResult(message.id, { ...textResult("Unknown tool."), isError: true }) };
    }
    default:
      return { status: 200, body: rpcError(message.id, -32601, "Method not found.") };
  }
}
