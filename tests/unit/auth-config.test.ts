import { afterEach, describe, expect, it, vi } from "vitest";
import { getAuthProviderName } from "@/app/_lib/auth/config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getAuthProviderName", () => {
  it("defaults to clerk", () => {
    vi.stubEnv("AUTH_PROVIDER", "");
    expect(getAuthProviderName()).toBe("clerk");
  });

  it("returns local outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_PROVIDER", "local");
    expect(getAuthProviderName()).toBe("local");
  });

  it("refuses local auth when NODE_ENV is production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_PROVIDER", "local");
    expect(() => getAuthProviderName()).toThrow(/only allowed/);
  });

  it("refuses local auth on a Vercel production deployment", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("AUTH_PROVIDER", "local");
    expect(() => getAuthProviderName()).toThrow(/only allowed/);
  });

  it("keeps clerk available in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_PROVIDER", "clerk");
    expect(getAuthProviderName()).toBe("clerk");
  });

  it("rejects unknown providers", () => {
    vi.stubEnv("AUTH_PROVIDER", "magic");
    expect(() => getAuthProviderName()).toThrow(/Invalid AUTH_PROVIDER/);
  });
});
