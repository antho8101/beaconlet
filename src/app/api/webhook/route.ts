import { NextResponse } from "next/server";
import { agentsFromProfile, createAgentId, primaryWebhookUrl } from "@/lib/agents";
import { adminDb } from "@/lib/firebase-admin";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { normalizeWebhookUrl } from "@/lib/webhook";

export async function PUT(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const body = (await request.json().catch(() => null)) as { webhookUrl?: string } | null;
  try {
    const webhookUrl = normalizeWebhookUrl(body?.webhookUrl || "");
    const agents = agentsFromProfile(session.profile);
    if (agents.length === 0) {
      agents.push({
        id: createAgentId(),
        name: "Agent",
        webhookUrl,
        enabled: true,
      });
    } else {
      agents[0] = { ...agents[0], webhookUrl, enabled: true };
    }
    await adminDb()
      .collection("users")
      .doc(session.uid)
      .set({ webhookUrl: primaryWebhookUrl(agents) || webhookUrl, agents }, { merge: true });
    return NextResponse.json({ webhookUrl, agents });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Invalid URL.", 400);
  }
}
