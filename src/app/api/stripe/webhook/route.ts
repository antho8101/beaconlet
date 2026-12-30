import { NextResponse } from "next/server";
import Stripe from "stripe";
import { jsonError } from "@/lib/http";
import {
  revokePlanForCharge,
  revokePlanForPaymentIntent,
  setPlanForCheckout,
  syncPlanFromInvoice,
  syncPlanFromSubscription,
} from "@/lib/stripe-billing";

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

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await setPlanForCheckout(stripe, event.data.object as Stripe.Checkout.Session);
      break;
    case "invoice.paid":
      await syncPlanFromInvoice(stripe, event.data.object as Stripe.Invoice);
      break;
    case "invoice.payment_failed":
      await syncPlanFromInvoice(stripe, event.data.object as Stripe.Invoice);
      break;
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncPlanFromSubscription(event.data.object as Stripe.Subscription);
      break;
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      if (charge.refunded) await revokePlanForCharge(stripe, charge);
      break;
    }
    case "charge.dispute.created": {
      const dispute = event.data.object as Stripe.Dispute;
      await revokePlanForPaymentIntent(stripe, dispute.payment_intent, dispute.charge);
      break;
    }
    case "radar.early_fraud_warning.created": {
      const warning = event.data.object as Stripe.Radar.EarlyFraudWarning;
      await revokePlanForPaymentIntent(stripe, warning.payment_intent, warning.charge);
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
