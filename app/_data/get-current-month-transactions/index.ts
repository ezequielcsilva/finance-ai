import { db } from "@/app/_lib/prisma";
import { requireUserId } from "@/app/_lib/auth";
import { getMonthDateRangeOf } from "@/app/_lib/date-range";

/** Transactions the signed-in user created this month (any date). */
export const getCurrentMonthTransactions = async () => {
  const userId = await requireUserId();
  return db.transaction.count({
    where: {
      userId,
      createdAt: getMonthDateRangeOf(new Date()),
    },
  });
};
