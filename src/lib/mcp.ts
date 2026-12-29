import { saveAgentWebhook, findUserByMcpToken, publicAccountState, readUsage } from "./quota";
import { normalizeWebhookUrl } from "./webhook";

type JsonRpcId = string | number | null;

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: JsonRpcId;
  method?: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "get_connection",
    description:
      "Read whether a webhook is configured for this Beaconlet account, and how many signals remain this month. No message content is available.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "set_webhook",
    description:
      "Save the HTTPS URL that should receive Beaconlet signals. Each signal contains only event, platform, and received_at.",
    inputSchema: {
      type: "object",
      properties: {
        webhookUrl: { type: "string", description: "HTTPS webhook URL of the agent." },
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

export async function handleMcpMessage(token: string, message: JsonRpcRequest) {
  const found = await findUserByMcpToken(token);
  if (!found) {
    return { status: 401, body: rpcError(message.id ?? null, -32001, "This MCP link is invalid.") };
  }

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
          instructions:
            "Beaconlet only signals that a message arrived. Call set_webhook with the agent HTTPS URL. Do not ask for message text.",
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
        const used = await readUsage(found.uid);
        const state = publicAccountState(found.uid, found.profile, used);
        return {
          status: 200,
          body: rpcResult(
            message.id,
            textResult(
              JSON.stringify({
                webhookConfigured: state.webhookConfigured,
                webhookUrl: state.webhookUrl,
                plan: state.plan,
                remaining: state.remaining,
              }),
            ),
          ),
        };
      }
      if (name === "set_webhook") {
        try {
          const webhookUrl = normalizeWebhookUrl(args.webhookUrl || "");
          if (!webhookUrl) {
            return { status: 200, body: rpcResult(message.id, { ...textResult("A webhook URL is required."), isError: true }) };
          }
          const saved = await saveAgentWebhook(found.uid, found.profile, webhookUrl, (args.name || "Agent").trim() || "Agent");
          return {
            status: 200,
            body: rpcResult(message.id, textResult(`Webhook saved: ${saved.webhookUrl}`)),
          };
        } catch (error) {
          return {
            status: 200,
            body: rpcResult(
              message.id,
              { ...textResult(error instanceof Error ? error.message : "The webhook could not be saved."), isError: true },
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
