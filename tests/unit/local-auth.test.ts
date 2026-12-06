import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// In-memory cookie jar standing in for next/headers.
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string) => {
      jar.set(name, value);
    },
    delete: (name: string) => {
      jar.delete(name);
    },
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { localAuthProvider, signInLocalUser, signOutLocalUser } = await import(
  "@/app/_lib/auth/local-provider"
);
const { LOCAL_AUTH_COOKIE, LOCAL_USERS } = await import(
  "@/app/_lib/auth/local-users"
);
const { signInLocal, signOutLocal } = await import(
  "@/app/login/_actions/local-auth"
);

const [ana, bruno] = LOCAL_USERS;

const formWithUser = (userId: unknown) => {
  const form = new FormData();
  if (typeof userId === "string") {
    form.set("userId", userId);
  }
  return form;
};

beforeEach(() => {
  jar.clear();
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("AUTH_PROVIDER", "local");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("local auth provider", () => {
  it("has nobody signed in without the cookie", async () => {
    expect(await localAuthProvider.getCurrentUserId()).toBeNull();
  });

  it("signs a seeded user in and out", async () => {
    signInLocalUser(ana.id);
    expect(jar.get(LOCAL_AUTH_COOKIE)).toBe(ana.id);
    expect(await localAuthProvider.getCurrentUserId()).toBe(ana.id);

    signOutLocalUser();
    expect(await localAuthProvider.getCurrentUserId()).toBeNull();
  });

  it("refuses to sign in unknown users", () => {
    expect(() => signInLocalUser("user_real_clerk_id")).toThrow(
      "Unknown local user",
    );
    expect(jar.has(LOCAL_AUTH_COOKIE)).toBe(false);
  });

  it("ignores a forged cookie with an unknown id", async () => {
    jar.set(LOCAL_AUTH_COOKIE, "user_real_clerk_id");
    expect(await localAuthProvider.getCurrentUserId()).toBeNull();
  });

  it("returns the seeded profile", async () => {
    expect(await localAuthProvider.getUser(bruno.id)).toMatchObject({
      id: bruno.id,
      name: bruno.name,
      subscriptionPlan: "premium",
    });
    expect(await localAuthProvider.getUser("nobody")).toBeNull();
  });

  it("stores plan changes from the mocked checkout", async () => {
    await localAuthProvider.updateUserSubscription(ana.id, {
      subscriptionPlan: "premium",
      stripeCustomerId: "cus_mock",
      stripeSubscriptionId: "sub_mock",
    });
    expect((await localAuthProvider.getUser(ana.id))?.subscriptionPlan).toBe(
      "premium",
    );
    await localAuthProvider.updateUserSubscription(ana.id, {
      subscriptionPlan: null,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
    });
    expect(
      (await localAuthProvider.getUser(ana.id))?.subscriptionPlan,
    ).toBeNull();
  });

  it("refuses every operation in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    jar.set(LOCAL_AUTH_COOKIE, ana.id);
    await expect(localAuthProvider.getCurrentUserId()).rejects.toThrow(
      /only allowed/,
    );
    await expect(localAuthProvider.getUser(ana.id)).rejects.toThrow(
      /only allowed/,
    );
    expect(() => signInLocalUser(ana.id)).toThrow(/only allowed/);
  });

  it("refuses every operation when Clerk is the provider", async () => {
    vi.stubEnv("AUTH_PROVIDER", "clerk");
    await expect(localAuthProvider.getCurrentUserId()).rejects.toThrow(
      "Local authentication is not enabled",
    );
    expect(() => signInLocalUser(ana.id)).toThrow(
      "Local authentication is not enabled",
    );
  });
});

describe("login server actions", () => {
  it("signs in and redirects to the dashboard", async () => {
    await expect(signInLocal(formWithUser(bruno.id))).rejects.toThrow(
      "REDIRECT:/",
    );
    expect(jar.get(LOCAL_AUTH_COOKIE)).toBe(bruno.id);
  });

  it("requires a user id", async () => {
    await expect(signInLocal(formWithUser(undefined))).rejects.toThrow(
      "Missing user id",
    );
  });

  it("signs out and redirects to the login page", async () => {
    jar.set(LOCAL_AUTH_COOKIE, ana.id);
    await expect(signOutLocal()).rejects.toThrow("REDIRECT:/login");
    expect(jar.has(LOCAL_AUTH_COOKIE)).toBe(false);
  });
});
