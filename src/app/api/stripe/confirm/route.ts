import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { activateCompletedCheckout } from "@/lib/stripe-billing";

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const body = (await request.json().catch(() => ({}))) as { sessionId?: string };
  try {
    const activated = await activateCompletedCheckout({
      uid: session.uid,
      stripeCustomerId: session.profile.stripeCustomerId,
      sessionId: typeof body.sessionId === "string" ? body.sessionId : "",
    });
    if (!activated) return jsonError("Stripe has not confirmed this checkout yet.", 409);
    return NextResponse.json(activated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout confirmation failed.";
    return jsonError(message, message.includes("not configured") ? 503 : 400);
  }
}
