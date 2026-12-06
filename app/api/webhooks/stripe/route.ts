import { updateUserSubscription } from "@/app/_lib/auth";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { handleStripeEvent } from "./handle-event";

export const POST = async (request: Request) => {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Stripe is not configured" },
      { status: 500 },
    );
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }
  const text = await request.text();
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-12-18.acacia",
  });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      text,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    // Invalid signature or payload: reject without crashing the route.
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const result = await handleStripeEvent(event, {
    updateUserSubscription,
    retrieveSubscription: (id) => stripe.subscriptions.retrieve(id),
  });
  if (result.status === "ignored" && result.reason.startsWith("missing")) {
    // Same as before: Stripe retries events answered with an error.
    return NextResponse.json({ error: result.reason }, { status: 400 });
  }
  return NextResponse.json({ received: true });
};
