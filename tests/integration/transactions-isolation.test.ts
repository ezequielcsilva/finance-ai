/**
 * Checks that users can only read and change their own transactions.
 * Needs a migrated PostgreSQL in DATABASE_URL (see README). It only creates and
 * deletes rows of its own "test_" user ids.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTestTransaction,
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
const { deleteTransaction } = await import(
  "@/app/transactions/_actions /delete-transaction"
);
const { getDashboard } = await import("@/app/_data/get-dashboard");

const ALICE = "test_isolation_alice";
const BOB = "test_isolation_bob";
const now = new Date();
const month = String(now.getMonth() + 1).padStart(2, "0");
const year = String(now.getFullYear());
const thisMonth = (day: number, hour = 12) =>
  new Date(now.getFullYear(), now.getMonth(), day, hour);

beforeEach(async () => {
  resetSession();
  await deleteTestTransactions(db, [ALICE, BOB]);
});

afterAll(async () => {
  await deleteTestTransactions(db, [ALICE, BOB]);
  await db.$disconnect();
});

describe("transaction isolation", () => {
  it("dashboard only aggregates the signed-in user's transactions", async () => {
    await createTestTransaction(db, {
      userId: ALICE,
      name: "Alice lunch",
      amount: 10,
      date: thisMonth(2),
    });
    await createTestTransaction(db, {
      userId: BOB,
      name: "Bob lunch",
      amount: 999,
      date: thisMonth(2),
    });

    signInAs(ALICE);
    const dashboard = await getDashboard(month, year);
    expect(dashboard.expensesTotal).toBe(10);
    expect(
      dashboard.lastTransactions.map((t: { name: string }) => t.name),
    ).toEqual(["Alice lunch"]);
  });

  it("a user cannot delete another user's transaction", async () => {
    const bobTransaction = await createTestTransaction(db, {
      userId: BOB,
      name: "Bob rent",
      amount: 100,
    });

    signInAs(ALICE);
    await expect(
      deleteTransaction({ transactionId: bobTransaction.id }),
    ).rejects.toThrow("Transaction not found");
    expect(
      await db.transaction.findUnique({ where: { id: bobTransaction.id } }),
    ).not.toBeNull();

    signInAs(BOB);
    await deleteTransaction({ transactionId: bobTransaction.id });
    expect(
      await db.transaction.findUnique({ where: { id: bobTransaction.id } }),
    ).toBeNull();
  });

  it("a user cannot edit another user's transaction", async () => {
    const bobTransaction = await createTestTransaction(db, {
      userId: BOB,
      name: "Bob rent",
      amount: 100,
    });

    signInAs(ALICE);
    await expect(
      upsertTransaction({
        id: bobTransaction.id,
        name: "Hijacked",
        amount: 1,
        type: "EXPENSE",
        category: "FOOD",
        paymentMethod: "PIX",
        date: new Date(),
      }),
    ).rejects.toThrow("Transaction not found");

    const unchanged = await db.transaction.findUnique({
      where: { id: bobTransaction.id },
    });
    expect(unchanged?.name).toBe("Bob rent");
    expect(unchanged?.userId).toBe(BOB);
  });

  it("new transactions are always owned by the signed-in user", async () => {
    signInAs(ALICE);
    await upsertTransaction({
      name: "Alice coffee",
      amount: 5,
      type: "EXPENSE",
      category: "FOOD",
      paymentMethod: "PIX",
      date: new Date(),
    });
    const created = await db.transaction.findFirst({
      where: { name: "Alice coffee", userId: { in: [ALICE, BOB] } },
    });
    expect(created?.userId).toBe(ALICE);
  });

  it("anonymous requests are rejected", async () => {
    await expect(getDashboard(month, year)).rejects.toThrow("Unauthorized");
  });
});

describe("dashboard month boundaries", () => {
  it("includes transactions on the last day of the month", async () => {
    const lastDay = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();
    await createTestTransaction(db, {
      userId: ALICE,
      name: "Last day",
      amount: 40,
      date: thisMonth(lastDay, 18),
    });
    await createTestTransaction(db, {
      userId: ALICE,
      name: "First day",
      amount: 60,
      date: thisMonth(1, 0),
    });

    signInAs(ALICE);
    const dashboard = await getDashboard(month, year);
    expect(dashboard.expensesTotal).toBe(100);
    expect(
      dashboard.lastTransactions.map((t: { name: string }) => t.name),
    ).toEqual(["Last day", "First day"]);
  });

  it("excludes transactions from the neighbouring months", async () => {
    await createTestTransaction(db, {
      userId: ALICE,
      name: "Previous month",
      date: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59),
    });
    await createTestTransaction(db, {
      userId: ALICE,
      name: "Next month",
      date: new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0),
    });

    signInAs(ALICE);
    const dashboard = await getDashboard(month, year);
    expect(dashboard.lastTransactions).toEqual([]);
    expect(dashboard.expensesTotal).toBe(0);
  });

  it("returns zeros instead of NaN for an empty month", async () => {
    signInAs(ALICE);
    const dashboard = await getDashboard(month, year);
    expect(dashboard.typesPercentage).toEqual({
      DEPOSIT: 0,
      EXPENSE: 0,
      INVESTMENT: 0,
    });
    expect(dashboard.balance).toBe(0);
    expect(dashboard.totalExpensePerCategory).toEqual([]);
  });
});
