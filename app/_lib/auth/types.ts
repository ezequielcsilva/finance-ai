export type SubscriptionPlan = "premium" | null;

export interface AppUser {
  id: string;
  name: string;
  email: string | null;
  subscriptionPlan: SubscriptionPlan;
}

export interface SubscriptionUpdate {
  subscriptionPlan: SubscriptionPlan;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

export interface AuthProvider {
  getCurrentUserId(): Promise<string | null>;
  getUser(userId: string): Promise<AppUser | null>;
  updateUserSubscription(
    userId: string,
    update: SubscriptionUpdate,
  ): Promise<void>;
}
