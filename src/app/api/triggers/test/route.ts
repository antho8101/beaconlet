import { NextResponse } from "next/server";
import { enabledWebhookUrls } from "@/lib/agents";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { triggerPayload } from "@/lib/webhook";
import { PLATFORMS, type Platform } from "@/lib/types";

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const webhookUrls = enabledWebhookUrls(session.profile);
  if (webhookUrls.length === 0) {
    return jsonError("Connect an agent first.", 400);
  }
  const body = (await request.json().catch(() => null)) as { platform?: Platform } | null;
  const platform = body?.platform && PLATFORMS.includes(body.platform) ? body.platform : "linkedin";
  try {
    for (const webhookUrl of webhookUrls) {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(triggerPayload(platform)),
      });
      if (!response.ok) {
        return jsonError(`The agent responded with ${response.status}.`, 502);
      }
    }
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Beaconlet could not reach the agent.", 502);
  }
}
