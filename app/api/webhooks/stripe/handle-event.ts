import type Stripe from "stripe";
import type { SubscriptionUpdate } from "@/app/_lib/auth/types";

export interface StripeEventDependencies {
  updateUserSubscription(
    userId: string,
    update: SubscriptionUpdate,
  ): Promise<void>;
  retrieveSubscription(subscriptionId: string): Promise<Stripe.Subscription>;
}

export type StripeEventResult =
  | { status: "updated"; userId: string; plan: "premium" | null }
  | { status: "ignored"; reason: string };

// Metadata key set by createStripeCheckout; the name is kept for
// compatibility with subscriptions created before the auth abstraction.
export const USER_ID_METADATA_KEY = "clerk_user_id";

const toId = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : (value?.id ?? null);

/**
 * Applies a verified Stripe event to the user's subscription plan.
 * Pure with respect to its dependencies, so it can be unit tested without
 * Stripe or Clerk.
 */
export const handleStripeEvent = async (
  event: Stripe.Event,
  deps: StripeEventDependencies,
): Promise<StripeEventResult> => {
  switch (event.type) {
    case "invoice.paid": {
      const { customer, subscription, subscription_details } =
        event.data.object;
      const userId = subscription_details?.metadata?.[USER_ID_METADATA_KEY];
      if (!userId) {
        return { status: "ignored", reason: "missing user id metadata" };
      }
      await deps.updateUserSubscription(userId, {
        subscriptionPlan: "premium",
        stripeCustomerId: toId(customer),
        stripeSubscriptionId: toId(subscription),
      });
      return { status: "updated", userId, plan: "premium" };
    }
    case "customer.subscription.deleted": {
      const subscription = await deps.retrieveSubscription(
        event.data.object.id,
      );
      const userId = subscription.metadata?.[USER_ID_METADATA_KEY];
      if (!userId) {
        return { status: "ignored", reason: "missing user id metadata" };
      }
      await deps.updateUserSubscription(userId, {
        subscriptionPlan: null,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
      });
      return { status: "updated", userId, plan: null };
    }
    default:
      return { status: "ignored", reason: `unhandled event ${event.type}` };
  }
};
