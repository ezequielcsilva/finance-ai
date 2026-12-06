"use client";

import { UserButton } from "@clerk/nextjs";
import { LogOutIcon } from "lucide-react";
import { signOutLocal } from "../login/_actions/local-auth";
import { useAuthSession } from "./auth-session-provider";
import { Button } from "./ui/button";

const UserMenu = () => {
  const { provider, localUser } = useAuthSession();
  if (provider === "clerk") {
    return <UserButton showName />;
  }
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm">{localUser?.name}</span>
      <span className="rounded-full bg-yellow-500/10 px-2 py-0.5 text-xs text-yellow-500">
        Auth local
      </span>
      <form action={signOutLocal}>
        <Button type="submit" variant="ghost" size="sm">
          <LogOutIcon />
          Sair
        </Button>
      </form>
    </div>
  );
};

export default UserMenu;
