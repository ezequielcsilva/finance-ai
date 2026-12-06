import { describe, expect, it } from "vitest";
import { upsertTransactionSchema } from "@/app/_actions/upsert-transaction/schema";
import { deleteTransactionSchema } from "@/app/transactions/_actions /delete-transaction/schema";
import { generateAiReportSchema } from "@/app/(home)/_actions/generate-ai-report/schema";

const validTransaction = {
  name: "Supermercado",
  amount: 150.75,
  type: "EXPENSE",
  category: "FOOD",
  paymentMethod: "DEBIT_CARD",
  date: new Date(2025, 0, 10),
};

describe("upsertTransactionSchema", () => {
  it("accepts a valid transaction", () => {
    expect(upsertTransactionSchema.safeParse(validTransaction).success).toBe(
      true,
    );
  });

  it("trims the name and rejects empty names", () => {
    expect(
      upsertTransactionSchema.parse({ ...validTransaction, name: "  Uber  " })
        .name,
    ).toBe("Uber");
    expect(
      upsertTransactionSchema.safeParse({ ...validTransaction, name: "   " })
        .success,
    ).toBe(false);
  });

  it.each([0, -10, Number.NaN])("rejects the amount %s", (amount) => {
    expect(
      upsertTransactionSchema.safeParse({ ...validTransaction, amount })
        .success,
    ).toBe(false);
  });

  it("rejects amounts sent as strings", () => {
    expect(
      upsertTransactionSchema.safeParse({ ...validTransaction, amount: "10" })
        .success,
    ).toBe(false);
  });

  it.each([
    ["type", "TRANSFER"],
    ["category", "TRAVEL"],
    ["paymentMethod", "BITCOIN"],
  ])("rejects an unknown %s", (field, value) => {
    expect(
      upsertTransactionSchema.safeParse({
        ...validTransaction,
        [field]: value,
      }).success,
    ).toBe(false);
  });

  it("requires a Date object", () => {
    expect(
      upsertTransactionSchema.safeParse({
        ...validTransaction,
        date: "2025-01-10",
      }).success,
    ).toBe(false);
  });

  it("requires every field", () => {
    for (const field of Object.keys(validTransaction)) {
      const input: Record<string, unknown> = { ...validTransaction };
      delete input[field];
      expect(upsertTransactionSchema.safeParse(input).success).toBe(false);
    }
  });
});

describe("deleteTransactionSchema", () => {
  it("accepts a uuid", () => {
    expect(
      deleteTransactionSchema.safeParse({
        transactionId: "3f1c2a7e-1d2b-4c5d-8e9f-0a1b2c3d4e5f",
      }).success,
    ).toBe(true);
  });

  it.each(["", "123", "not-a-uuid", "' OR 1=1 --"])(
    "rejects the id %j",
    (transactionId) => {
      expect(deleteTransactionSchema.safeParse({ transactionId }).success).toBe(
        false,
      );
    },
  );
});

describe("generateAiReportSchema", () => {
  it("accepts month MM and year yyyy", () => {
    expect(
      generateAiReportSchema.safeParse({ month: "07", year: "2025" }).success,
    ).toBe(true);
  });

  it.each([
    { month: "13", year: "2025" },
    { month: "aa", year: "2025" },
    { month: "07", year: "abcd" },
  ])("rejects %j", (input) => {
    expect(generateAiReportSchema.safeParse(input).success).toBe(false);
  });
});
