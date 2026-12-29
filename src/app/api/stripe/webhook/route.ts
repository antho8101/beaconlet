import { NextResponse } from "next/server";
import Stripe from "stripe";
import { adminDb } from "@/lib/firebase-admin";
import { jsonError } from "@/lib/http";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !webhookSecret) {
    return jsonError("Stripe is not configured yet.", 503);
  }

  const stripe = new Stripe(secret);
  const signature = request.headers.get("stripe-signature");
  if (!signature) return jsonError("Stripe signature missing.", 400);
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch {
    return jsonError("Invalid Stripe signature.", 400);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const uid = session.metadata?.uid;
    if (uid) {
      await adminDb().collection("users").doc(uid).set(
        {
          plan: "pro",
          stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
        },
        { merge: true },
      );
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    const customerId = typeof subscription.customer === "string" ? subscription.customer : "";
    if (customerId) {
      const snap = await adminDb().collection("users").where("stripeCustomerId", "==", customerId).limit(1).get();
      if (!snap.empty) {
        await snap.docs[0].ref.set({ plan: "free" }, { merge: true });
      }
    }
  }

  return NextResponse.json({ received: true });
}
