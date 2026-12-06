import { describe, expect, it } from "vitest";
import {
  findLocalUser,
  LOCAL_USERS,
  setLocalUserPlan,
} from "@/app/_lib/auth/local-users";

describe("local users", () => {
  it("has at least two seeded users, with distinct local_ ids", () => {
    expect(LOCAL_USERS.length).toBeGreaterThanOrEqual(2);
    const ids = LOCAL_USERS.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    // Never collides with Clerk ids ("user_...").
    ids.forEach((id) => expect(id).toMatch(/^local_/));
  });

  it("includes a basic and a premium user", () => {
    const plans = LOCAL_USERS.map(({ subscriptionPlan }) => subscriptionPlan);
    expect(plans).toContain(null);
    expect(plans).toContain("premium");
  });

  it("does not resolve unknown ids", () => {
    expect(findLocalUser("user_2abcRealClerkId")).toBeNull();
    expect(findLocalUser("")).toBeNull();
  });

  it("applies plan changes from the mocked checkout", () => {
    const [user] = LOCAL_USERS;
    setLocalUserPlan(user.id, "premium");
    expect(findLocalUser(user.id)?.subscriptionPlan).toBe("premium");
    setLocalUserPlan(user.id, null);
    expect(findLocalUser(user.id)?.subscriptionPlan).toBeNull();
  });
});
