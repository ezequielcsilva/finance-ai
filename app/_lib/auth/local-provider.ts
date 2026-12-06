import { cookies } from "next/headers";
import { getAuthProviderName } from "./config";
import {
  findLocalUser,
  LOCAL_AUTH_COOKIE,
  setLocalUserPlan,
} from "./local-users";
import { AuthProvider } from "./types";

// Re-checked on every call so the local provider can never serve a request in
// production, even if it was somehow selected.
const assertLocalAuth = () => {
  if (getAuthProviderName() !== "local") {
    throw new Error("Local authentication is not enabled");
  }
};

export const localAuthProvider: AuthProvider = {
  async getCurrentUserId() {
    assertLocalAuth();
    const userId = cookies().get(LOCAL_AUTH_COOKIE)?.value;
    if (!userId || !findLocalUser(userId)) {
      return null;
    }
    return userId;
  },

  async getUser(userId) {
    assertLocalAuth();
    return findLocalUser(userId);
  },

  async updateUserSubscription(userId, update) {
    assertLocalAuth();
    setLocalUserPlan(userId, update.subscriptionPlan);
  },
};

export const signInLocalUser = (userId: string) => {
  assertLocalAuth();
  if (!findLocalUser(userId)) {
    throw new Error("Unknown local user");
  }
  cookies().set(LOCAL_AUTH_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
};

export const signOutLocalUser = () => {
  assertLocalAuth();
  cookies().delete(LOCAL_AUTH_COOKIE);
};
