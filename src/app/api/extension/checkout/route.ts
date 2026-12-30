import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/firebase-admin";
import { bearerToken, corsPreflight, jsonError, withCors } from "@/lib/http";
import { findUserByExtensionToken } from "@/lib/quota";
import { createCheckoutUrl } from "@/lib/stripe-billing-session";

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return jsonError("The server is not connected to Firebase yet.", 503);
  }
  const token = bearerToken(request);
  if (!token) return jsonError("Sign in required.", 401);
  const found = await findUserByExtensionToken(token);
  if (!found) return jsonError("Sign in again.", 401);
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  try {
    const url = await createCheckoutUrl({
      uid: found.uid,
      email: found.profile.email,
      stripeCustomerId: found.profile.stripeCustomerId,
      origin,
    });
    return withCors(NextResponse.json({ url }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout is unavailable.";
    return jsonError(message, message.includes("not configured") ? 503 : 400);
  }
}
