import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { createCheckoutUrl } from "@/lib/stripe-billing-session";

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  try {
    const url = await createCheckoutUrl({
      uid: session.uid,
      email: session.email,
      stripeCustomerId: session.profile.stripeCustomerId,
      origin,
    });
    return NextResponse.json({ url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout is unavailable.";
    return jsonError(message, message.includes("not configured") ? 503 : 400);
  }
}
