import type { SubscriptionPlan } from "../_lib/auth/types";

/** Transactions a user on the free (basic) plan may create per month. */
export const FREE_PLAN_MONTHLY_TRANSACTION_LIMIT = 10;

export const TRANSACTION_LIMIT_REACHED_MESSAGE =
  "Monthly transaction limit reached for the basic plan";

/**
 * Whether a user on `plan` who already created `createdThisMonth` transactions
 * this month may create another one. Premium users have no limit.
 */
export const canCreateTransaction = (
  plan: SubscriptionPlan,
  createdThisMonth: number,
): boolean => {
  if (plan === "premium") {
    return true;
  }
  return createdThisMonth < FREE_PLAN_MONTHLY_TRANSACTION_LIMIT;
};
