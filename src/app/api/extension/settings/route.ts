import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { bearerToken, corsPreflight, jsonError, withCors } from "@/lib/http";
import { findUserByExtensionToken, publicAccountState, readUsage, saveReplyMode } from "@/lib/quota";
import { normalizeReplyMode } from "@/lib/reply";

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
  const body = (await request.json().catch(() => null)) as { replyMode?: string } | null;
  if (body?.replyMode !== "direct" && body?.replyMode !== "validate") {
    return jsonError("Choose whether the agent replies directly or asks first.", 400);
  }
  const replyMode = normalizeReplyMode(body.replyMode);
  await saveReplyMode(found.uid, replyMode);
  const used = await readUsage(found.uid);
  return withCors(NextResponse.json(publicAccountState(found.uid, { ...found.profile, replyMode }, used)));
}
