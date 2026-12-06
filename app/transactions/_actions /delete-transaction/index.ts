"use server";

import { db } from "@/app/_lib/prisma";
import { requireUserId } from "@/app/_lib/auth";
import { DeleteTransactionSchema } from "./schema";
import { revalidatePath } from "next/cache";

export const deleteTransaction = async ({
  transactionId,
}: DeleteTransactionSchema) => {
  const userId = await requireUserId();
  // deleteMany scoped by userId: a user can only delete their own transactions.
  const { count } = await db.transaction.deleteMany({
    where: {
      id: transactionId,
      userId,
    },
  });
  if (count === 0) {
    throw new Error("Transaction not found");
  }
  revalidatePath("/transactions");
  revalidatePath("/");
};
