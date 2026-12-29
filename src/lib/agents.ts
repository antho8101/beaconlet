import { randomBytes } from "crypto";
import { MAX_AGENTS, type Agent, type UserProfile } from "./types";
import { normalizeWebhookUrl } from "./webhook";

export function createAgentId() {
  return `ag_${randomBytes(8).toString("hex")}`;
}

export function agentsFromProfile(profile: UserProfile): Agent[] {
  if (Array.isArray(profile.agents) && profile.agents.length > 0) {
    return profile.agents.map((agent) => ({
      id: agent.id,
      name: agent.name,
      webhookUrl: agent.webhookUrl,
      enabled: agent.enabled !== false,
    }));
  }
  if (profile.webhookUrl) {
    return [
      {
        id: "default",
        name: "Agent",
        webhookUrl: profile.webhookUrl,
        enabled: true,
      },
    ];
  }
  return [];
}

export function enabledWebhookUrls(profile: UserProfile) {
  return agentsFromProfile(profile)
    .filter((agent) => agent.enabled && agent.webhookUrl)
    .map((agent) => agent.webhookUrl);
}

export function primaryWebhookUrl(agents: Agent[]) {
  return agents.find((agent) => agent.enabled && agent.webhookUrl)?.webhookUrl || agents[0]?.webhookUrl || "";
}

export function normalizeAgents(input: unknown): Agent[] {
  if (!Array.isArray(input)) {
    throw new Error("Agents must be a list.");
  }
  if (input.length > MAX_AGENTS) {
    throw new Error(`You can connect up to ${MAX_AGENTS} agents.`);
  }
  const seen = new Set<string>();
  return input.map((item, index) => {
    const raw = item as Partial<Agent> | null;
    const name = (raw?.name || "").trim() || `Agent ${index + 1}`;
    const webhookUrl = normalizeWebhookUrl(raw?.webhookUrl || "");
    if (!webhookUrl) {
      throw new Error("Each agent needs a URL.");
    }
    const id = (raw?.id || "").trim() || createAgentId();
    if (seen.has(id)) {
      throw new Error("Each agent needs a unique id.");
    }
    seen.add(id);
    return {
      id,
      name: name.slice(0, 40),
      webhookUrl,
      enabled: raw?.enabled !== false,
    };
  });
}
