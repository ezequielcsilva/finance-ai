import { TransactionCategory, TransactionType } from "@prisma/client";
import { TotalExpensePerCategory, TransactionPercentagePerType } from "./types";

/**
 * Rounded percentage of `part` in `total`. Returns 0 instead of NaN/Infinity
 * when the total is zero (e.g. a month without transactions).
 */
export const calculatePercentage = (part: number, total: number): number => {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  return Math.round((part / total) * 100);
};

/** Converts Prisma aggregate results (Decimal | null) to a plain number. */
export const toAmount = (value: unknown): number => {
  if (value === null || value === undefined) {
    return 0;
  }
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
};

export interface TotalsPerType {
  depositsTotal: number;
  investmentsTotal: number;
  expensesTotal: number;
}

export const calculateBalance = ({
  depositsTotal,
  investmentsTotal,
  expensesTotal,
}: TotalsPerType): number => depositsTotal - investmentsTotal - expensesTotal;

export const calculateTypesPercentage = (
  totals: TotalsPerType,
): TransactionPercentagePerType => {
  const total =
    totals.depositsTotal + totals.investmentsTotal + totals.expensesTotal;
  return {
    [TransactionType.DEPOSIT]: calculatePercentage(totals.depositsTotal, total),
    [TransactionType.EXPENSE]: calculatePercentage(totals.expensesTotal, total),
    [TransactionType.INVESTMENT]: calculatePercentage(
      totals.investmentsTotal,
      total,
    ),
  };
};

export interface CategoryAggregate {
  category: TransactionCategory;
  _sum: { amount: unknown };
}

/** Expenses per category, sorted from the largest to the smallest amount. */
export const calculateExpensesPerCategory = (
  groups: CategoryAggregate[],
  expensesTotal: number,
): TotalExpensePerCategory[] =>
  groups
    .map((group) => {
      const totalAmount = toAmount(group._sum.amount);
      return {
        category: group.category,
        totalAmount,
        percentageOfTotal: calculatePercentage(totalAmount, expensesTotal),
      };
    })
    .sort((a, b) => b.totalAmount - a.totalAmount);
