// Seeds sample transactions for the local test users (AUTH_PROVIDER=local).
// Only rows belonging to the "local_" fixture users are touched, so running it
// against a database that also holds real users never affects their data.
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed local test data with NODE_ENV=production.");
  process.exit(1);
}

const users = JSON.parse(
  readFileSync(new URL("./fixtures/local-users.json", import.meta.url), "utf8"),
);
const [ana, bruno] = users;

// Dates relative to now: current month and the previous one.
const now = new Date();
const day = (monthOffset, dayOfMonth) =>
  new Date(now.getFullYear(), now.getMonth() + monthOffset, dayOfMonth, 12);

const transactionsByUser = {
  [ana.id]: [
    ["Salário", "DEPOSIT", 5000, "SALARY", "BANK_TRANSFER", day(0, 5)],
    ["Aluguel", "EXPENSE", 1500, "HOUSING", "BANK_SLIP", day(0, 6)],
    ["Supermercado", "EXPENSE", 620.4, "FOOD", "DEBIT_CARD", day(0, 8)],
    ["Uber", "EXPENSE", 85.9, "TRANSPORTATION", "CREDIT_CARD", day(0, 9)],
    ["Tesouro Selic", "INVESTMENT", 800, "OTHER", "PIX", day(0, 10)],
    ["Salário", "DEPOSIT", 5000, "SALARY", "BANK_TRANSFER", day(-1, 5)],
    ["Cinema", "EXPENSE", 64, "ENTERTAINMENT", "CREDIT_CARD", day(-1, 14)],
  ],
  [bruno.id]: [
    ["Pró-labore", "DEPOSIT", 12000, "SALARY", "PIX", day(0, 1)],
    ["Financiamento", "EXPENSE", 3200, "HOUSING", "BANK_SLIP", day(0, 3)],
    ["Plano de saúde", "EXPENSE", 890, "HEALTH", "DEBIT_CARD", day(0, 4)],
    ["Curso online", "EXPENSE", 349.9, "EDUCATION", "CREDIT_CARD", day(0, 7)],
    ["Energia", "EXPENSE", 310.25, "UTILITY", "PIX", day(0, 10)],
    ["Ações", "INVESTMENT", 2500, "OTHER", "BANK_TRANSFER", day(0, 12)],
    ["Restaurante", "EXPENSE", 230, "FOOD", "CREDIT_CARD", day(-1, 20)],
    ["Pró-labore", "DEPOSIT", 12000, "SALARY", "PIX", day(-1, 1)],
  ],
};

const prisma = new PrismaClient();

try {
  for (const user of users) {
    const rows = transactionsByUser[user.id] ?? [];
    await prisma.$transaction([
      prisma.transaction.deleteMany({ where: { userId: user.id } }),
      prisma.transaction.createMany({
        data: rows.map(
          ([name, type, amount, category, paymentMethod, date]) => ({
            name,
            type,
            amount,
            category,
            paymentMethod,
            date,
            userId: user.id,
          }),
        ),
      }),
    ]);
    console.log(
      `Seeded ${rows.length} transactions for ${user.name} (${user.id})`,
    );
  }
} finally {
  await prisma.$disconnect();
}
