import type { AppUser, SubscriptionPlan } from "@/app/_lib/auth/types";

/**
 * In-memory replacement for the auth abstraction (app/_lib/auth) in tests:
 * the test chooses who is signed in and which plan they have.
 *
 * Usage in a test file:
 *   vi.mock("@/app/_lib/auth", async () =>
 *     (await import("../helpers/session")).mockAuthModule(),
 *   );
 */
export const testSession = {
  userId: null as string | null,
  plans: new Map<string, SubscriptionPlan>(),
};

export const signInAs = (userId: string, plan: SubscriptionPlan = null) => {
  testSession.userId = userId;
  testSession.plans.set(userId, plan);
};

export const signOut = () => {
  testSession.userId = null;
};

export const resetSession = () => {
  testSession.userId = null;
  testSession.plans.clear();
};

const buildUser = (userId: string): AppUser => ({
  id: userId,
  name: userId,
  email: `${userId}@example.test`,
  subscriptionPlan: testSession.plans.get(userId) ?? null,
});

export const mockAuthModule = () => ({
  getAuthProviderName: () => "local" as const,
  isLocalAuthEnabled: () => true,
  getCurrentUserId: async () => testSession.userId,
  requireUserId: async () => {
    if (!testSession.userId) {
      throw new Error("Unauthorized");
    }
    return testSession.userId;
  },
  getCurrentUser: async () =>
    testSession.userId ? buildUser(testSession.userId) : null,
  updateUserSubscription: async (
    userId: string,
    update: { subscriptionPlan: SubscriptionPlan },
  ) => {
    testSession.plans.set(userId, update.subscriptionPlan);
  },
});
