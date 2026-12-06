const MONTH_PATTERN = /^(0?[1-9]|1[0-2])$/;
const YEAR_PATTERN = /^\d{4}$/;

export interface DateRange {
  /** First instant of the period (inclusive). */
  gte: Date;
  /** First instant after the period (exclusive). */
  lt: Date;
}

/**
 * Range covering a whole calendar month, for Prisma `where` filters.
 *
 * `month` is 1-12 (with or without a leading zero) and `year` has 4 digits. The end is the first instant
 * of the next month (exclusive), so transactions on the last day of the month
 * are included. Both bounds use the server's local time zone, the same one
 * used when transactions are created.
 */
export const getMonthDateRange = (month: string, year: string): DateRange => {
  if (!MONTH_PATTERN.test(month) || !YEAR_PATTERN.test(year)) {
    throw new Error(`Invalid month/year: ${month}/${year}`);
  }
  const monthIndex = Number(month) - 1;
  const yearNumber = Number(year);
  return {
    gte: new Date(yearNumber, monthIndex, 1),
    lt: new Date(yearNumber, monthIndex + 1, 1),
  };
};

/** Range for the calendar month that contains `date`. */
export const getMonthDateRangeOf = (date: Date): DateRange =>
  getMonthDateRange(
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getFullYear()),
  );
