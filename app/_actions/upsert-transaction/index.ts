"use server";

import { db } from "@/app/_lib/prisma";
import { requireUserId } from "@/app/_lib/auth";
import { canUserAddTransaction } from "@/app/_data/can-user-add-transaction";
import { TRANSACTION_LIMIT_REACHED_MESSAGE } from "@/app/_constants/plans";
import {
  TransactionCategory,
  TransactionPaymentMethod,
  TransactionType,
} from "@prisma/client";
import { upsertTransactionSchema } from "./schema";
import { revalidatePath } from "next/cache";

interface UpsertTransactionParams {
  id?: string;
  name: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  paymentMethod: TransactionPaymentMethod;
  date: Date;
}

export const upsertTransaction = async (params: UpsertTransactionParams) => {
  upsertTransactionSchema.parse(params);
  const userId = await requireUserId();
  if (params.id) {
    // Only the owner may edit an existing transaction.
    const existing = await db.transaction.findFirst({
      where: { id: params.id, userId },
      select: { id: true },
    });
    if (!existing) {
      throw new Error("Transaction not found");
    }
  } else if (!(await canUserAddTransaction())) {
    // The button is disabled in the UI, but the limit of the basic plan must
    // also hold for direct calls to this server action. Editing is always
    // allowed: it does not create a new transaction.
    throw new Error(TRANSACTION_LIMIT_REACHED_MESSAGE);
  }
  await db.transaction.upsert({
    update: { ...params, userId },
    create: { ...params, userId },
    where: {
      id: params?.id ?? "",
    },
  });
  revalidatePath("/transactions");
  revalidatePath("/");
};
