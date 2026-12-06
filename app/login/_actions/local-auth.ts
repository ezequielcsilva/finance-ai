"use server";

import { redirect } from "next/navigation";
import {
  signInLocalUser,
  signOutLocalUser,
} from "@/app/_lib/auth/local-provider";

// Both actions throw unless AUTH_PROVIDER=local in a non-production
// environment (enforced inside signInLocalUser / signOutLocalUser).

export const signInLocal = async (formData: FormData) => {
  const userId = formData.get("userId");
  if (typeof userId !== "string") {
    throw new Error("Missing user id");
  }
  signInLocalUser(userId);
  redirect("/");
};

export const signOutLocal = async () => {
  signOutLocalUser();
  redirect("/login");
};
