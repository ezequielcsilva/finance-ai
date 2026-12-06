import { auth, clerkClient } from "@clerk/nextjs/server";
import { AuthProvider, SubscriptionPlan } from "./types";

export const clerkAuthProvider: AuthProvider = {
  async getCurrentUserId() {
    const { userId } = await auth();
    return userId;
  },

  async getUser(userId) {
    const user = await clerkClient().users.getUser(userId);
    const email =
      user.primaryEmailAddress?.emailAddress ??
      user.emailAddresses[0]?.emailAddress ??
      null;
    return {
      id: user.id,
      name: user.fullName || user.username || email || user.id,
      email,
      subscriptionPlan:
        user.publicMetadata.subscriptionPlan === "premium"
          ? "premium"
          : (null as SubscriptionPlan),
    };
  },

  async updateUserSubscription(userId, update) {
    await clerkClient().users.updateUser(userId, {
      privateMetadata: {
        stripeCustomerId: update.stripeCustomerId,
        stripeSubscriptionId: update.stripeSubscriptionId,
      },
      publicMetadata: {
        subscriptionPlan: update.subscriptionPlan,
      },
    });
  },
};
