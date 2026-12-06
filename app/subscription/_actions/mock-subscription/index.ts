"use server";

import { requireUserId, updateUserSubscription } from "@/app/_lib/auth";
import { isStripeMocked } from "@/app/_lib/stripe-mock";
import { revalidatePath } from "next/cache";

// Simulates the Stripe checkout / cancellation for local development and
// tests. Refused unless Stripe is mocked (local auth + no Stripe key).
export const setMockSubscription = async (plan: "premium" | null) => {
  if (!isStripeMocked()) {
    throw new Error("Stripe mock is not enabled");
  }
  const userId = await requireUserId();
  await updateUserSubscription(userId, {
    subscriptionPlan: plan,
    stripeCustomerId: plan ? "cus_mock" : null,
    stripeSubscriptionId: plan ? "sub_mock" : null,
  });
  revalidatePath("/", "layout");
};
