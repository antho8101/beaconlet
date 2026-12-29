import { NextResponse } from "next/server";
import Stripe from "stripe";
import { adminDb } from "@/lib/firebase-admin";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/session";

export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("error" in session) return session.error;
  const secret = process.env.STRIPE_SECRET_KEY;
  const price = process.env.STRIPE_PRICE_ID;
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  if (!secret || !price) {
    return jsonError("Stripe is not configured yet.", 503);
  }

  const stripe = new Stripe(secret);
  let customerId = session.profile.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: session.email || undefined,
      metadata: { uid: session.uid },
    });
    customerId = customer.id;
    await adminDb().collection("users").doc(session.uid).set({ stripeCustomerId: customerId }, { merge: true });
  }

  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    success_url: `${origin}/dashboard?checkout=success`,
    cancel_url: `${origin}/dashboard?checkout=canceled`,
    metadata: { uid: session.uid },
  });

  return NextResponse.json({ url: checkout.url });
}
