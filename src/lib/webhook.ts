import type { Platform } from "./types";

export function normalizeWebhookUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("The agent URL is not valid.");
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("The agent URL must use HTTPS.");
  }
  return url.toString();
}

export function triggerPayload(
  platform: Platform,
  extra?: { instruction?: string; replyMode?: string; remaining?: number | null; quotaNotice?: string | null },
) {
  return {
    event: "message.received",
    platform,
    received_at: new Date().toISOString(),
    ...(extra?.instruction ? { instruction: extra.instruction } : {}),
    ...(extra?.replyMode ? { reply_mode: extra.replyMode } : {}),
    ...(extra && "remaining" in extra ? { remaining: extra.remaining } : {}),
    ...(extra?.quotaNotice ? { quota_notice: extra.quotaNotice } : {}),
  };
}
