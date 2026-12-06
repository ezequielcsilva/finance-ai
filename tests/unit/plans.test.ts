import { describe, expect, it } from "vitest";
import {
  canCreateTransaction,
  FREE_PLAN_MONTHLY_TRANSACTION_LIMIT,
} from "@/app/_constants/plans";

describe("canCreateTransaction", () => {
  it("limits the basic plan to 10 transactions per month", () => {
    expect(FREE_PLAN_MONTHLY_TRANSACTION_LIMIT).toBe(10);
  });

  it("allows basic users below the limit", () => {
    expect(canCreateTransaction(null, 0)).toBe(true);
    expect(canCreateTransaction(null, 9)).toBe(true);
  });

  it("blocks basic users at or above the limit", () => {
    expect(canCreateTransaction(null, 10)).toBe(false);
    expect(canCreateTransaction(null, 11)).toBe(false);
  });

  it("never limits premium users", () => {
    expect(canCreateTransaction("premium", 0)).toBe(true);
    expect(canCreateTransaction("premium", 10)).toBe(true);
    expect(canCreateTransaction("premium", 10_000)).toBe(true);
  });
});
