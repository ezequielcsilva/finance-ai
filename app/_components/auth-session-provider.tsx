"use client";

import { createContext, ReactNode, useContext } from "react";
import type { AuthProviderName } from "../_lib/auth/config";

interface AuthSession {
  provider: AuthProviderName;
  // Only populated for the local provider; with Clerk, Clerk's own components
  // and hooks own the user state.
  localUser: { id: string; name: string } | null;
}

const AuthSessionContext = createContext<AuthSession>({
  provider: "clerk",
  localUser: null,
});

export const AuthSessionProvider = ({
  value,
  children,
}: {
  value: AuthSession;
  children: ReactNode;
}) => (
  <AuthSessionContext.Provider value={value}>
    {children}
  </AuthSessionContext.Provider>
);

export const useAuthSession = () => useContext(AuthSessionContext);
