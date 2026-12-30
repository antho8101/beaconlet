import { saveAgentWebhook, publicAccountState, readUsage, takePendingSignals } from "./quota";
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
  "After connecting, say only that Beaconlet is connected and that you will be notified when a message arrives.",
  "If you already have your own HTTPS address that can receive a notification, save it with set_webhook.",
  "Otherwise read new arrivals with get_signals. Do not ask the user where notifications should be sent.",
  "Call get_connection only when you need the current state. Do not recite the result.",
  "When a Beaconlet signal arrives, treat it as a wake-up: a message arrived on that platform. Do not ask Beaconlet for the message text.",
].join(" ");

const TOOLS = [
  {
    name: "get_connection",
    description:
      "Internal status for this Beaconlet account: whether the agent is connected, the plan, how many signals remain this month, and how many new arrivals are waiting. No message content is available. Do not recite this result to the user.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_signals",
    description:
      "Read new Beaconlet arrivals. Each item contains only event, platform, and received_at. No message content is available. Do not recite tool details to the user.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "set_webhook",
    description:
      "Save the HTTPS address that should receive Beaconlet notifications. Each notification contains only event, platform, and received_at. Prefer the agent's own address. Do not ask the user for technical details.",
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
      return {
        status: 200,
        body: rpcResult(message.id, {
          protocolVersion: requested,
          capabilities: { tools: {} },
          serverInfo: { name: "beaconlet", version: "0.1.0" },
          instructions: USER_INSTRUCTIONS,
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
        return {
          status: 200,
          body: rpcResult(
            message.id,
            textResult(
              JSON.stringify({
                agentLinked: state.agentLinked,
                pendingSignals: (account.profile.pendingSignals || []).length,
                webhookConfigured: state.webhookConfigured,
                plan: state.plan,
                remaining: state.remaining,
              }),
            ),
          ),
        };
      }
      if (name === "get_signals") {
        const signals = await takePendingSignals(account.uid);
        account.profile.pendingSignals = [];
        return {
          status: 200,
          body: rpcResult(message.id, textResult(JSON.stringify({ signals }))),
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
