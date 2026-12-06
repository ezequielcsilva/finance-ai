import { isLocalAuthEnabled } from "./auth";

/**
 * Stripe is mocked only when local authentication is active (which is itself
 * impossible in production) and no Stripe secret key is configured. With real
 * Stripe keys, the regular checkout flow runs even in local mode.
 */
export const isStripeMocked = () =>
  isLocalAuthEnabled() && !process.env.STRIPE_SECRET_KEY;
