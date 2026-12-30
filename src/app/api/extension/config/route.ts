import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { bearerToken, corsPreflight, jsonError, withCors } from "@/lib/http";
import { ensureMcpToken, findUserByExtensionToken, publicAccountState, readUsage } from "@/lib/quota";
import { profileAfterCheckout } from "@/lib/stripe-billing";

export function OPTIONS() {
  return corsPreflight();
}

export async function GET(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const token = bearerToken(request);
  if (!token) return jsonError("Sign in required.", 401);
  const found = await findUserByExtensionToken(token);
  if (!found) return jsonError("Sign in again.", 401);
  await ensureMcpToken(found.uid, found.profile);
  const profile = await profileAfterCheckout(found.uid, found.profile);
  const used = await readUsage(found.uid);
  return withCors(NextResponse.json(publicAccountState(found.uid, profile, used)));
}
