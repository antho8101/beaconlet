import { NextResponse } from "next/server";
import { adminConfigured, adminDb } from "@/lib/firebase-admin";
import { corsPreflight, jsonError, withCors } from "@/lib/http";
import { createPairCode, ensureMcpToken, issueExtensionToken, publicAccountState, readUsage } from "@/lib/quota";
import { requireUser } from "@/lib/session";

const PAIR_TTL_MS = 10 * 60 * 1000;

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const body = (await request.json().catch(() => null)) as { action?: string; code?: string } | null;
  const action = body?.action || "start";

  if (action === "start") {
    const code = createPairCode();
    await adminDb()
      .collection("extensionPairs")
      .doc(code)
      .set({
        status: "pending",
        createdAt: new Date().toISOString(),
        expiresAt: Date.now() + PAIR_TTL_MS,
      });
    return withCors(NextResponse.json({ code }));
  }

  if (action === "complete") {
    const session = await requireUser(request);
    if ("error" in session) return session.error;
    const code = (body?.code || "").trim();
    if (!code) return jsonError("The pairing code is missing.", 400);
    const ref = adminDb().collection("extensionPairs").doc(code);
    const snap = await ref.get();
    const pair = snap.data() as { status?: string; expiresAt?: number } | undefined;
    if (!snap.exists || !pair || (pair.expiresAt || 0) < Date.now()) {
      return jsonError("This pairing request has expired. Start again from the extension.", 400);
    }
    const token = await issueExtensionToken(session.uid);
    const profile = { ...session.profile, email: session.profile.email || session.email };
    await ensureMcpToken(session.uid, profile);
    const used = await readUsage(session.uid);
    await ref.set(
      {
        status: "ready",
        token,
        account: publicAccountState(session.uid, profile, used),
        expiresAt: Date.now() + PAIR_TTL_MS,
      },
      { merge: true },
    );
    return withCors(NextResponse.json({ ok: true }));
  }

  return jsonError("Unknown pairing action.", 400);
}

export async function GET(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const code = new URL(request.url).searchParams.get("code")?.trim() || "";
  if (!code) return jsonError("The pairing code is missing.", 400);
  const snap = await adminDb().collection("extensionPairs").doc(code).get();
  const pair = snap.data() as
    | { status?: string; token?: string; account?: unknown; expiresAt?: number }
    | undefined;
  if (!snap.exists || !pair || (pair.expiresAt || 0) < Date.now()) {
    return jsonError("This pairing request has expired. Start again from the extension.", 400);
  }
  if (pair.status !== "ready" || !pair.token) {
    return withCors(NextResponse.json({ status: "pending" }));
  }
  await snap.ref.delete();
  return withCors(NextResponse.json({ status: "ready", token: pair.token, account: pair.account }));
}
