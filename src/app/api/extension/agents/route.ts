import { NextResponse } from "next/server";
import { normalizeAgents, primaryWebhookUrl } from "@/lib/agents";
import { adminDb, adminConfigured } from "@/lib/firebase-admin";
import { bearerToken, corsPreflight, jsonError, withCors } from "@/lib/http";
import { findUserByExtensionToken, publicAccountState, readUsage } from "@/lib/quota";

export function OPTIONS() {
  return corsPreflight();
}

export async function PUT(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const token = bearerToken(request);
  if (!token) return jsonError("Sign in required.", 401);
  const found = await findUserByExtensionToken(token);
  if (!found) return jsonError("Sign in again.", 401);

  const body = (await request.json().catch(() => null)) as { agents?: unknown } | null;
  try {
    const agents = normalizeAgents(body?.agents);
    const webhookUrl = primaryWebhookUrl(agents);
    await adminDb().collection("users").doc(found.uid).set({ agents, webhookUrl }, { merge: true });
    const used = await readUsage(found.uid);
    return withCors(
      NextResponse.json(
        publicAccountState(found.uid, { ...found.profile, agents, webhookUrl }, used),
      ),
    );
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "The agents could not be saved.", 400);
  }
}
