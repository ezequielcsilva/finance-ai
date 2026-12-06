import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import {
  calculateBalance,
  calculateExpensesPerCategory,
  calculatePercentage,
  calculateTypesPercentage,
  toAmount,
} from "@/app/_data/get-dashboard/calculations";

describe("calculatePercentage", () => {
  it("rounds to the nearest integer", () => {
    expect(calculatePercentage(1, 3)).toBe(33);
    expect(calculatePercentage(2, 3)).toBe(67);
    expect(calculatePercentage(50, 100)).toBe(50);
  });

  it("returns 0 when the total is zero instead of NaN", () => {
    expect(calculatePercentage(0, 0)).toBe(0);
    expect(calculatePercentage(10, 0)).toBe(0);
  });

  it("returns 0 for invalid numbers", () => {
    expect(calculatePercentage(Number.NaN, 10)).toBe(0);
    expect(calculatePercentage(10, Number.NaN)).toBe(0);
    expect(calculatePercentage(10, Number.POSITIVE_INFINITY)).toBe(0);
    expect(calculatePercentage(10, -5)).toBe(0);
  });
});

describe("toAmount", () => {
  it("converts Prisma decimals", () => {
    expect(toAmount(new Prisma.Decimal("1234.56"))).toBe(1234.56);
  });

  it("treats empty aggregates as zero", () => {
    expect(toAmount(null)).toBe(0);
    expect(toAmount(undefined)).toBe(0);
  });

  it("accepts numbers and numeric strings", () => {
    expect(toAmount(42)).toBe(42);
    expect(toAmount("10.5")).toBe(10.5);
  });

  it("returns 0 for values that are not numbers", () => {
    expect(toAmount("abc")).toBe(0);
    expect(toAmount({})).toBe(0);
  });
});

describe("calculateBalance", () => {
  it("subtracts investments and expenses from deposits", () => {
    expect(
      calculateBalance({
        depositsTotal: 5000,
        investmentsTotal: 800,
        expensesTotal: 2270.3,
      }),
    ).toBeCloseTo(1929.7);
  });

  it("can be negative", () => {
    expect(
      calculateBalance({
        depositsTotal: 100,
        investmentsTotal: 0,
        expensesTotal: 250,
      }),
    ).toBe(-150);
  });
});

describe("calculateTypesPercentage", () => {
  it("splits the month total per transaction type", () => {
    expect(
      calculateTypesPercentage({
        depositsTotal: 500,
        investmentsTotal: 200,
        expensesTotal: 300,
      }),
    ).toEqual({ DEPOSIT: 50, INVESTMENT: 20, EXPENSE: 30 });
  });

  it("returns zeros for a month without transactions", () => {
    expect(
      calculateTypesPercentage({
        depositsTotal: 0,
        investmentsTotal: 0,
        expensesTotal: 0,
      }),
    ).toEqual({ DEPOSIT: 0, INVESTMENT: 0, EXPENSE: 0 });
  });

  it("gives 100% to the only type used", () => {
    expect(
      calculateTypesPercentage({
        depositsTotal: 0,
        investmentsTotal: 0,
        expensesTotal: 99.9,
      }),
    ).toEqual({ DEPOSIT: 0, INVESTMENT: 0, EXPENSE: 100 });
  });
});

describe("calculateExpensesPerCategory", () => {
  it("computes each category share of the expenses", () => {
    const result = calculateExpensesPerCategory(
      [
        { category: "FOOD", _sum: { amount: new Prisma.Decimal(250) } },
        { category: "HOUSING", _sum: { amount: new Prisma.Decimal(750) } },
      ],
      1000,
    );
    expect(result).toEqual([
      { category: "HOUSING", totalAmount: 750, percentageOfTotal: 75 },
      { category: "FOOD", totalAmount: 250, percentageOfTotal: 25 },
    ]);
  });

  it("sorts categories from the largest to the smallest amount", () => {
    const result = calculateExpensesPerCategory(
      [
        { category: "HEALTH", _sum: { amount: 10 } },
        { category: "EDUCATION", _sum: { amount: 30 } },
        { category: "UTILITY", _sum: { amount: 20 } },
      ],
      60,
    );
    expect(result.map(({ category }) => category)).toEqual([
      "EDUCATION",
      "UTILITY",
      "HEALTH",
    ]);
  });

  it("handles categories with an empty sum", () => {
    expect(
      calculateExpensesPerCategory(
        [{ category: "OTHER", _sum: { amount: null } }],
        0,
      ),
    ).toEqual([{ category: "OTHER", totalAmount: 0, percentageOfTotal: 0 }]);
  });

  it("returns an empty list when there are no expenses", () => {
    expect(calculateExpensesPerCategory([], 0)).toEqual([]);
  });
});
