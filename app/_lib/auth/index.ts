import { clerkAuthProvider } from "./clerk-provider";
import { getAuthProviderName } from "./config";
import { localAuthProvider } from "./local-provider";
import { AppUser, AuthProvider, SubscriptionUpdate } from "./types";

export type { AppUser, SubscriptionPlan, SubscriptionUpdate } from "./types";
export { getAuthProviderName, isLocalAuthEnabled } from "./config";

const getProvider = (): AuthProvider =>
  getAuthProviderName() === "local" ? localAuthProvider : clerkAuthProvider;

/** Id of the signed-in user, or null when nobody is signed in. */
export const getCurrentUserId = (): Promise<string | null> =>
  getProvider().getCurrentUserId();

/** Id of the signed-in user; throws "Unauthorized" when nobody is signed in. */
export const requireUserId = async (): Promise<string> => {
  const userId = await getCurrentUserId();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
};

/** Profile of the signed-in user, or null when nobody is signed in. */
export const getCurrentUser = async (): Promise<AppUser | null> => {
  const userId = await getCurrentUserId();
  if (!userId) {
    return null;
  }
  return getProvider().getUser(userId);
};

export const updateUserSubscription = (
  userId: string,
  update: SubscriptionUpdate,
) => getProvider().updateUserSubscription(userId, update);
