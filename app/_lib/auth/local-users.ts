import localUsers from "@/prisma/fixtures/local-users.json";
import { AppUser, SubscriptionPlan } from "./types";

// Seeded users available when AUTH_PROVIDER=local. The same fixture is used by
// prisma/seed.mjs, so the ids always match the seeded transactions. Ids are
// prefixed with "local_" so they can never collide with Clerk ids ("user_...").
export const LOCAL_USERS: AppUser[] = localUsers.map((user) => ({
  ...user,
  subscriptionPlan: user.subscriptionPlan === "premium" ? "premium" : null,
}));

export const LOCAL_AUTH_COOKIE = "finance-ai-local-user";

// Plan changes made through the mocked Stripe checkout live in memory for the
// lifetime of the dev server process (globalThis survives hot reloads).
const globalForPlans = globalThis as unknown as {
  localPlanOverrides?: Map<string, SubscriptionPlan>;
};
const planOverrides = (globalForPlans.localPlanOverrides ??= new Map());

export const findLocalUser = (userId: string): AppUser | null => {
  const user = LOCAL_USERS.find(({ id }) => id === userId);
  if (!user) {
    return null;
  }
  return {
    ...user,
    subscriptionPlan: planOverrides.has(userId)
      ? (planOverrides.get(userId) ?? null)
      : user.subscriptionPlan,
  };
};

export const setLocalUserPlan = (userId: string, plan: SubscriptionPlan) => {
  planOverrides.set(userId, plan);
};
