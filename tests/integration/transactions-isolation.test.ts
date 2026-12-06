/**
 * Checks that users can only read and change their own transactions.
 * Needs a migrated PostgreSQL in DATABASE_URL (see README). It only creates and
 * deletes rows of its own "test_" user ids.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is required for integration tests (try scripts/local-postgres.sh start).",
  );
}

// The signed-in user is controlled by the test instead of Clerk/cookies.
const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/app/_lib/auth", () => ({
  getCurrentUserId: async () => session.userId,
  requireUserId: async () => {
    if (!session.userId) throw new Error("Unauthorized");
    return session.userId;
  },
}));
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

const createTransaction = (userId: string, name: string, amount: number) =>
  db.transaction.create({
    data: {
      userId,
      name,
      amount,
      type: "EXPENSE",
      category: "FOOD",
      paymentMethod: "PIX",
      date: new Date(now.getFullYear(), now.getMonth(), 2, 12),
    },
  });

const cleanup = () =>
  db.transaction.deleteMany({ where: { userId: { in: [ALICE, BOB] } } });

beforeEach(async () => {
  session.userId = null;
  await cleanup();
});

afterAll(async () => {
  await cleanup();
  await db.$disconnect();
});

describe("transaction isolation", () => {
  it("dashboard only aggregates the signed-in user's transactions", async () => {
    await createTransaction(ALICE, "Alice lunch", 10);
    await createTransaction(BOB, "Bob lunch", 999);

    session.userId = ALICE;
    const dashboard = await getDashboard(month, year);
    expect(dashboard.expensesTotal).toBe(10);
    expect(
      dashboard.lastTransactions.map((t: { name: string }) => t.name),
    ).toEqual(["Alice lunch"]);
  });

  it("a user cannot delete another user's transaction", async () => {
    const bobTransaction = await createTransaction(BOB, "Bob rent", 100);

    session.userId = ALICE;
    await expect(
      deleteTransaction({ transactionId: bobTransaction.id }),
    ).rejects.toThrow("Transaction not found");
    expect(
      await db.transaction.findUnique({ where: { id: bobTransaction.id } }),
    ).not.toBeNull();

    session.userId = BOB;
    await deleteTransaction({ transactionId: bobTransaction.id });
    expect(
      await db.transaction.findUnique({ where: { id: bobTransaction.id } }),
    ).toBeNull();
  });

  it("a user cannot edit another user's transaction", async () => {
    const bobTransaction = await createTransaction(BOB, "Bob rent", 100);

    session.userId = ALICE;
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
    session.userId = ALICE;
    await upsertTransaction({
      name: "Alice coffee",
      amount: 5,
      type: "EXPENSE",
      category: "FOOD",
      paymentMethod: "PIX",
      date: new Date(),
    });
    const created = await db.transaction.findFirst({
      where: { name: "Alice coffee" },
    });
    expect(created?.userId).toBe(ALICE);
  });

  it("anonymous requests are rejected", async () => {
    await expect(getDashboard(month, year)).rejects.toThrow("Unauthorized");
  });
});
