import type {
  PrismaClient,
  TransactionCategory,
  TransactionPaymentMethod,
  TransactionType,
} from "@prisma/client";

export interface TestTransactionInput {
  userId: string;
  name?: string;
  amount?: number;
  type?: TransactionType;
  category?: TransactionCategory;
  paymentMethod?: TransactionPaymentMethod;
  date?: Date;
  createdAt?: Date;
}

let counter = 0;

/** Inserts a transaction directly in the database with sensible defaults. */
export const createTestTransaction = (
  db: PrismaClient,
  input: TestTransactionInput,
) => {
  counter += 1;
  return db.transaction.create({
    data: {
      userId: input.userId,
      name: input.name ?? `Test transaction ${counter}`,
      amount: input.amount ?? 10,
      type: input.type ?? "EXPENSE",
      category: input.category ?? "FOOD",
      paymentMethod: input.paymentMethod ?? "PIX",
      date: input.date ?? new Date(),
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    },
  });
};

/** Inserts `count` transactions for `userId`. */
export const createTestTransactions = async (
  db: PrismaClient,
  userId: string,
  count: number,
  overrides: Omit<TestTransactionInput, "userId"> = {},
) => {
  for (let index = 0; index < count; index += 1) {
    await createTestTransaction(db, { ...overrides, userId });
  }
};

/** Removes every transaction of the given test users. */
export const deleteTestTransactions = (db: PrismaClient, userIds: string[]) =>
  db.transaction.deleteMany({ where: { userId: { in: userIds } } });

export const requireDatabaseUrl = () => {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required for integration tests (try scripts/local-postgres.sh start).",
    );
  }
};
