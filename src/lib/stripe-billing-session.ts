import { randomBytes } from "crypto";
import Stripe from "stripe";
import { adminDb } from "./firebase-admin";
import { isComplimentaryEmail } from "./types";

function checkoutIdentifier() {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const bytes = randomBytes(8);
  let suffix = "";
  for (const byte of bytes) suffix += letters[byte % letters.length];
  return `beaconlet_checkout_${suffix}`;
}

export async function createCheckoutUrl(input: {
  uid: string;
  email: string;
  stripeCustomerId: string | null;
  origin: string;
}) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const price = process.env.STRIPE_PRICE_ID;
  if (!secret || !price) {
    throw new Error("Stripe is not configured yet.");
  }
  const stripe = new Stripe(secret);
  let customerId = input.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: input.email || undefined,
      metadata: { uid: input.uid },
    });
    customerId = customer.id;
    await adminDb().collection("users").doc(input.uid).set({ stripeCustomerId: customerId }, { merge: true });
  }
  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    managed_payments: { enabled: true },
    allow_promotion_codes: true,
    payment_method_collection: "if_required",
    success_url: `${input.origin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/dashboard?checkout=canceled`,
    metadata: { uid: input.uid },
    integration_identifier: checkoutIdentifier(),
  });
  if (!checkout.url) throw new Error("Checkout is unavailable.");
  return checkout.url;
}

export async function createPortalUrl(input: {
  email: string;
  stripeCustomerId: string | null;
  origin: string;
}) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Stripe is not configured yet.");
  if (isComplimentaryEmail(input.email) || !input.stripeCustomerId) {
    throw new Error("There is no subscription to manage.");
  }
  const stripe = new Stripe(secret);
  const portal = await stripe.billingPortal.sessions.create({
    customer: input.stripeCustomerId,
    return_url: `${input.origin}/dashboard`,
  });
  return portal.url;
}
