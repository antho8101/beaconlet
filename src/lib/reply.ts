import type { ReplyMode } from "./types";

export function normalizeReplyMode(value: unknown): ReplyMode {
  return value === "direct" ? "direct" : "validate";
}

export function replyInstruction(mode: ReplyMode) {
  if (mode === "direct") {
    return "A message arrived. You may reply directly if you are able to. Do not wait for the user to validate the reply. Beaconlet does not provide the message text.";
  }
  return "A message arrived. Ask the user to validate any reply before it is sent. Beaconlet does not provide the message text.";
}

export function quotaNotice(remaining: number | null) {
  if (remaining === null) return null;
  if (remaining <= 0) {
    return "The free quota of 50 signals is used up. Tell the user, and say the Agent plan unlocks unlimited signals.";
  }
  if (remaining <= 5) {
    return `Only ${remaining} free signal${remaining === 1 ? "" : "s"} remain this month. Tell the user.`;
  }
  return null;
}
