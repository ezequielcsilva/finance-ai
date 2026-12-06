/**
 * The basic plan allows 10 new transactions per month. The limit is enforced
 * by the upsertTransaction server action, not only by the disabled button.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTestTransaction,
  createTestTransactions,
  deleteTestTransactions,
  requireDatabaseUrl,
} from "../helpers/transactions";
import { resetSession, signInAs } from "../helpers/session";

requireDatabaseUrl();

vi.mock("@/app/_lib/auth", async () =>
  (await import("../helpers/session")).mockAuthModule(),
);
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { db } = await import("@/app/_lib/prisma");
const { upsertTransaction } = await import("@/app/_actions/upsert-transaction");
const { canUserAddTransaction } = await import(
  "@/app/_data/can-user-add-transaction"
);
const { getCurrentMonthTransactions } = await import(
  "@/app/_data/get-current-month-transactions"
);
const {
  FREE_PLAN_MONTHLY_TRANSACTION_LIMIT,
  TRANSACTION_LIMIT_REACHED_MESSAGE,
} = await import("@/app/_constants/plans");

const BASIC = "test_limit_basic";
const PREMIUM = "test_limit_premium";
const OTHER = "test_limit_other";
const USERS = [BASIC, PREMIUM, OTHER];

const newTransaction = (name = "New expense") => ({
  name,
  amount: 12.5,
  type: "EXPENSE" as const,
  category: "FOOD" as const,
  paymentMethod: "PIX" as const,
  date: new Date(),
});

const countFor = (userId: string) =>
  db.transaction.count({ where: { userId } });

beforeEach(async () => {
  resetSession();
  await deleteTestTransactions(db, USERS);
});

afterAll(async () => {
  await deleteTestTransactions(db, USERS);
  await db.$disconnect();
});

describe("basic plan monthly limit", () => {
  it("allows creating transactions below the limit", async () => {
    signInAs(BASIC);
    await createTestTransactions(
      db,
      BASIC,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT - 1,
    );
    expect(await canUserAddTransaction()).toBe(true);

    await upsertTransaction(newTransaction("10th"));
    expect(await countFor(BASIC)).toBe(FREE_PLAN_MONTHLY_TRANSACTION_LIMIT);
  });

  it("rejects the 11th transaction of the month on the server", async () => {
    signInAs(BASIC);
    await createTestTransactions(
      db,
      BASIC,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT,
    );
    expect(await canUserAddTransaction()).toBe(false);

    await expect(upsertTransaction(newTransaction("11th"))).rejects.toThrow(
      TRANSACTION_LIMIT_REACHED_MESSAGE,
    );
    expect(await countFor(BASIC)).toBe(FREE_PLAN_MONTHLY_TRANSACTION_LIMIT);
  });

  it("still allows editing existing transactions at the limit", async () => {
    signInAs(BASIC);
    await createTestTransactions(
      db,
      BASIC,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT - 1,
    );
    const existing = await createTestTransaction(db, {
      userId: BASIC,
      name: "Before edit",
    });

    await upsertTransaction({
      ...newTransaction("After edit"),
      id: existing.id,
    });

    const edited = await db.transaction.findUnique({
      where: { id: existing.id },
    });
    expect(edited?.name).toBe("After edit");
    expect(await countFor(BASIC)).toBe(FREE_PLAN_MONTHLY_TRANSACTION_LIMIT);
  });

  it("only counts transactions created this month", async () => {
    signInAs(BASIC);
    const lastMonth = new Date();
    lastMonth.setDate(1);
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    await createTestTransactions(
      db,
      BASIC,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT,
      { createdAt: lastMonth, date: lastMonth },
    );

    expect(await getCurrentMonthTransactions()).toBe(0);
    await upsertTransaction(newTransaction());
    expect(await getCurrentMonthTransactions()).toBe(1);
  });

  it("counts by creation date, not by the transaction date", async () => {
    signInAs(BASIC);
    // Created now, but dated in the past: still counts for this month.
    const pastDate = new Date(2020, 0, 15);
    await createTestTransactions(
      db,
      BASIC,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT,
      { date: pastDate },
    );
    await expect(upsertTransaction(newTransaction())).rejects.toThrow(
      TRANSACTION_LIMIT_REACHED_MESSAGE,
    );
  });

  it("does not count other users' transactions", async () => {
    await createTestTransactions(
      db,
      OTHER,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT,
    );

    signInAs(BASIC);
    expect(await getCurrentMonthTransactions()).toBe(0);
    expect(await canUserAddTransaction()).toBe(true);
    await upsertTransaction(newTransaction());
    expect(await countFor(BASIC)).toBe(1);
  });
});

describe("premium plan", () => {
  it("has no monthly limit", async () => {
    signInAs(PREMIUM, "premium");
    await createTestTransactions(
      db,
      PREMIUM,
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT + 2,
    );
    expect(await canUserAddTransaction()).toBe(true);

    await upsertTransaction(newTransaction("Unlimited"));
    expect(await countFor(PREMIUM)).toBe(
      FREE_PLAN_MONTHLY_TRANSACTION_LIMIT + 3,
    );
  });
});

describe("anonymous requests", () => {
  it("cannot create transactions", async () => {
    await expect(upsertTransaction(newTransaction())).rejects.toThrow(
      "Unauthorized",
    );
  });
});
