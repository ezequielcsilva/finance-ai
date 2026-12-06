import { db } from "@/app/_lib/prisma";
import { TransactionType } from "@prisma/client";
import { requireUserId } from "@/app/_lib/auth";
import { getMonthDateRange } from "@/app/_lib/date-range";
import {
  calculateBalance,
  calculateExpensesPerCategory,
  calculateTypesPercentage,
  toAmount,
} from "./calculations";

export const getDashboard = async (month: string, year: string) => {
  const userId = await requireUserId();

  const where = {
    userId,
    date: getMonthDateRange(month, year),
  };
  const sumOfType = async (type: TransactionType) =>
    toAmount(
      (
        await db.transaction.aggregate({
          where: { ...where, type },
          _sum: { amount: true },
        })
      )._sum.amount,
    );
  const [depositsTotal, investmentsTotal, expensesTotal] = await Promise.all([
    sumOfType(TransactionType.DEPOSIT),
    sumOfType(TransactionType.INVESTMENT),
    sumOfType(TransactionType.EXPENSE),
  ]);
  const totals = { depositsTotal, investmentsTotal, expensesTotal };

  const expenseGroups = await db.transaction.groupBy({
    by: ["category"],
    where: {
      ...where,
      type: TransactionType.EXPENSE,
    },
    _sum: {
      amount: true,
    },
  });
  const lastTransactions = await db.transaction.findMany({
    where,
    orderBy: { date: "desc" },
    take: 15,
  });
  return {
    balance: calculateBalance(totals),
    depositsTotal,
    investmentsTotal,
    expensesTotal,
    typesPercentage: calculateTypesPercentage(totals),
    totalExpensePerCategory: calculateExpensesPerCategory(
      expenseGroups,
      expensesTotal,
    ),
    lastTransactions: JSON.parse(JSON.stringify(lastTransactions)),
  };
};
