import Stripe from "stripe";
import { adminDb } from "./firebase-admin";
import { isComplimentaryEmail, type Plan } from "./types";

function idOf(value: string | { id: string } | null | undefined) {
  if (!value) return "";
  return typeof value === "string" ? value : value.id;
}

export async function setPlanForCustomer(customerId: string, plan: Plan) {
  if (!customerId) return;
  const snap = await adminDb().collection("users").where("stripeCustomerId", "==", customerId).limit(1).get();
  if (snap.empty) return;
  const profile = snap.docs[0].data() as { email?: string };
  if (plan === "free" && isComplimentaryEmail(profile.email)) return;
  await snap.docs[0].ref.set({ plan }, { merge: true });
}

async function promotionCodeFromSession(stripe: Stripe, session: Stripe.Checkout.Session) {
  const full = await stripe.checkout.sessions.retrieve(session.id, {
    expand: ["discounts.promotion_code"],
  });
  for (const discount of full.discounts || []) {
    const promotion = discount.promotion_code;
    if (!promotion) continue;
    if (typeof promotion === "string") {
      const retrieved = await stripe.promotionCodes.retrieve(promotion);
      if (retrieved.code) return retrieved.code;
      continue;
    }
    if (promotion.code) return promotion.code;
  }
  return "";
}

async function rememberPromotionCode(customerId: string, uid: string | undefined, promotionCode: string) {
  if (!promotionCode) return;
  if (customerId) {
    const snap = await adminDb().collection("users").where("stripeCustomerId", "==", customerId).limit(1).get();
    if (!snap.empty) {
      await snap.docs[0].ref.set({ promotionCode }, { merge: true });
      return;
    }
  }
  if (uid) await adminDb().collection("users").doc(uid).set({ promotionCode }, { merge: true });
}

export async function setPlanForCheckout(stripe: Stripe, session: Stripe.Checkout.Session) {
  if (session.mode !== "subscription") return;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return;
  const customerId = idOf(session.customer);
  const promotionCode = await promotionCodeFromSession(stripe, session);
  if (customerId) {
    await setPlanForCustomer(customerId, "pro");
    await rememberPromotionCode(customerId, session.metadata?.uid, promotionCode);
    return;
  }
  const uid = session.metadata?.uid;
  if (!uid) return;
  await adminDb().collection("users").doc(uid).set({ plan: "pro", ...(promotionCode ? { promotionCode } : {}) }, { merge: true });
}

function sessionBelongsToUser(session: Stripe.Checkout.Session, uid: string, stripeCustomerId: string | null) {
  if (session.metadata?.uid && session.metadata.uid !== uid) return false;
  const customerId = idOf(session.customer);
  if (stripeCustomerId && customerId && customerId !== stripeCustomerId) return false;
  return true;
}

export async function activateCompletedCheckout(input: {
  uid: string;
  stripeCustomerId: string | null;
  sessionId?: string;
}) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || !input.stripeCustomerId) return null;
  const stripe = new Stripe(secret);
  let session: Stripe.Checkout.Session | null = null;
  if (input.sessionId) {
    session = await stripe.checkout.sessions.retrieve(input.sessionId);
  } else {
    const list = await stripe.checkout.sessions.list({
      customer: input.stripeCustomerId,
      limit: 5,
      status: "complete",
    });
    session = list.data.find((item) => item.mode === "subscription") || null;
  }
  if (!session || session.status !== "complete") return null;
  if (!sessionBelongsToUser(session, input.uid, input.stripeCustomerId)) return null;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return null;
  await setPlanForCheckout(stripe, session);
  const promotionCode = await promotionCodeFromSession(stripe, session);
  return { plan: "pro" as const, promotionCode };
}

export async function profileAfterCheckout<T extends { plan: Plan; stripeCustomerId: string | null; promotionCode?: string | null }>(
  uid: string,
  profile: T,
) {
  if (profile.plan === "pro" || !profile.stripeCustomerId) return profile;
  try {
    const activated = await activateCompletedCheckout({
      uid,
      stripeCustomerId: profile.stripeCustomerId,
    });
    if (!activated) return profile;
    return {
      ...profile,
      plan: "pro" as const,
      promotionCode: activated.promotionCode || profile.promotionCode || null,
    };
  } catch {
    return profile;
  }
}

function subscriptionIdFromInvoice(invoice: Stripe.Invoice) {
  if (invoice.parent?.type !== "subscription_details") return "";
  return idOf(invoice.parent.subscription_details?.subscription);
}

export async function syncPlanFromInvoice(stripe: Stripe, invoice: Stripe.Invoice) {
  const subscriptionId = subscriptionIdFromInvoice(invoice);
  if (!subscriptionId) return;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  await syncPlanFromSubscription(subscription);
}

export async function syncPlanFromSubscription(subscription: Stripe.Subscription) {
  const customerId = idOf(subscription.customer);
  switch (subscription.status) {
    case "active":
    case "trialing":
    case "past_due":
      await setPlanForCustomer(customerId, "pro");
      return;
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
    case "paused":
    case "incomplete":
      await setPlanForCustomer(customerId, "free");
      return;
    default:
      return;
  }
}

async function paymentIntentIdFromCharge(stripe: Stripe, chargeId: string) {
  const charge = await stripe.charges.retrieve(chargeId);
  return idOf(charge.payment_intent);
}

export async function customerIdFromPaymentIntent(stripe: Stripe, paymentIntentId: string) {
  if (!paymentIntentId) return "";
  let startingAfter: string | undefined;
  for (;;) {
    const page = await stripe.invoicePayments.list({
      payment: { type: "payment_intent", payment_intent: paymentIntentId },
      status: "paid",
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    for (const payment of page.data) {
      const invoiceId = idOf(payment.invoice);
      if (!invoiceId) continue;
      const invoice = await stripe.invoices.retrieve(invoiceId);
      if (invoice.parent?.type !== "subscription_details") continue;
      return idOf(invoice.customer);
    }
    if (!page.has_more || page.data.length === 0) return "";
    startingAfter = page.data[page.data.length - 1]?.id;
  }
}

export async function revokePlanForCharge(stripe: Stripe, charge: Stripe.Charge) {
  const paymentIntentId = idOf(charge.payment_intent) || (await paymentIntentIdFromCharge(stripe, charge.id));
  const customerId = (await customerIdFromPaymentIntent(stripe, paymentIntentId)) || idOf(charge.customer);
  await setPlanForCustomer(customerId, "free");
}

export async function revokePlanForPaymentIntent(
  stripe: Stripe,
  paymentIntent: string | Stripe.PaymentIntent | null | undefined,
  charge: string | Stripe.Charge | null | undefined,
) {
  const paymentIntentId = idOf(paymentIntent);
  if (paymentIntentId) {
    const customerId = await customerIdFromPaymentIntent(stripe, paymentIntentId);
    if (customerId) {
      await setPlanForCustomer(customerId, "free");
      return;
    }
  }
  const chargeId = idOf(charge ?? null);
  if (!chargeId) return;
  const retrieved = await stripe.charges.retrieve(chargeId);
  await revokePlanForCharge(stripe, retrieved);
}
