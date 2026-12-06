import { getCurrentUser } from "@/app/_lib/auth";
import { canCreateTransaction } from "@/app/_constants/plans";
import { getCurrentMonthTransactions } from "../get-current-month-transactions";

export const canUserAddTransaction = async () => {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  if (user.subscriptionPlan === "premium") {
    return true;
  }
  const currentMonthTransactions = await getCurrentMonthTransactions();
  return canCreateTransaction(user.subscriptionPlan, currentMonthTransactions);
};
