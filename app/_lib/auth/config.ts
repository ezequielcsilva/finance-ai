// Edge-safe: this module is imported by middleware.ts, so it must not depend
// on Node.js-only APIs.

export type AuthProviderName = "clerk" | "local";

const isProductionEnvironment = () =>
  process.env.NODE_ENV === "production" ||
  process.env.VERCEL_ENV === "production";

/**
 * Returns the authentication provider configured through AUTH_PROVIDER.
 *
 * Clerk is the default. The local provider is meant exclusively for
 * development and automated tests: it is refused whenever the app runs (or is
 * built) in production mode, so a misconfigured deployment fails loudly
 * instead of silently accepting unauthenticated users.
 */
export const getAuthProviderName = (): AuthProviderName => {
  const value = (process.env.AUTH_PROVIDER || "clerk").trim().toLowerCase();
  if (value !== "clerk" && value !== "local") {
    throw new Error(
      `Invalid AUTH_PROVIDER "${process.env.AUTH_PROVIDER}". Use "clerk" or "local".`,
    );
  }
  if (value === "local" && isProductionEnvironment()) {
    throw new Error(
      "AUTH_PROVIDER=local is only allowed in development and test environments. " +
        "Remove it (or set AUTH_PROVIDER=clerk) for production.",
    );
  }
  return value;
};

export const isLocalAuthEnabled = () => getAuthProviderName() === "local";
