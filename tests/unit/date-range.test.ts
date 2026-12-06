import { describe, expect, it } from "vitest";
import { getMonthDateRange, getMonthDateRangeOf } from "@/app/_lib/date-range";

describe("getMonthDateRange", () => {
  it("starts at the first instant of the month", () => {
    const { gte } = getMonthDateRange("03", "2025");
    expect(gte).toEqual(new Date(2025, 2, 1, 0, 0, 0, 0));
  });

  it("ends at the first instant of the next month (exclusive)", () => {
    const { lt } = getMonthDateRange("03", "2025");
    expect(lt).toEqual(new Date(2025, 3, 1, 0, 0, 0, 0));
  });

  it("includes the whole last day of the month", () => {
    // Regression: the previous filter ended at new Date(year, month, 0), the
    // *start* of the last day, so its transactions were left out.
    const { gte, lt } = getMonthDateRange("01", "2025");
    const lastDayEvening = new Date(2025, 0, 31, 23, 59, 59);
    expect(lastDayEvening >= gte && lastDayEvening < lt).toBe(true);
  });

  it("excludes the first instant of the next month", () => {
    const { lt } = getMonthDateRange("01", "2025");
    const nextMonth = new Date(2025, 1, 1, 0, 0, 0);
    expect(nextMonth < lt).toBe(false);
  });

  it("rolls December over to January of the next year", () => {
    const { gte, lt } = getMonthDateRange("12", "2024");
    expect(gte).toEqual(new Date(2024, 11, 1));
    expect(lt).toEqual(new Date(2025, 0, 1));
  });

  it("handles February in leap and non-leap years", () => {
    const leap = getMonthDateRange("02", "2024");
    expect(leap.lt).toEqual(new Date(2024, 2, 1));
    const feb29 = new Date(2024, 1, 29, 12);
    expect(feb29 >= leap.gte && feb29 < leap.lt).toBe(true);

    const common = getMonthDateRange("02", "2025");
    expect(common.lt).toEqual(new Date(2025, 2, 1));
  });

  it.each([
    ["13", "2025"],
    ["00", "2025"],
    ["ab", "2025"],
    ["01", "25"],
    ["01", "20255"],
    ["-1", "2025"],
    ["01", "year"],
    ["", ""],
  ])("rejects invalid month/year %s/%s", (month, year) => {
    expect(() => getMonthDateRange(month, year)).toThrow(/Invalid month/);
  });

  it("accepts months without a leading zero", () => {
    expect(getMonthDateRange("1", "2025")).toEqual(
      getMonthDateRange("01", "2025"),
    );
  });
});

describe("getMonthDateRangeOf", () => {
  it("returns the month containing the date", () => {
    const { gte, lt } = getMonthDateRangeOf(new Date(2025, 6, 15, 10, 30));
    expect(gte).toEqual(new Date(2025, 6, 1));
    expect(lt).toEqual(new Date(2025, 7, 1));
  });

  it("works on the first and last instants of a month", () => {
    const first = getMonthDateRangeOf(new Date(2025, 4, 1, 0, 0, 0));
    expect(first.gte).toEqual(new Date(2025, 4, 1));
    const last = getMonthDateRangeOf(new Date(2025, 4, 31, 23, 59, 59, 999));
    expect(last.gte).toEqual(new Date(2025, 4, 1));
    expect(last.lt).toEqual(new Date(2025, 5, 1));
  });
});
