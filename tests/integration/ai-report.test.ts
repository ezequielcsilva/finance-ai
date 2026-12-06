/**
 * The AI report must only send the signed-in user's transactions of the
 * selected month to OpenAI, and only premium users may generate it.
 * OpenAI is mocked: no request leaves the machine.
 */
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  createTestTransaction,
  deleteTestTransactions,
  requireDatabaseUrl,
} from "../helpers/transactions";
import { resetSession, signInAs } from "../helpers/session";

requireDatabaseUrl();

const openAi = vi.hoisted(() => ({
  prompts: [] as string[],
  create: async ({
    messages,
  }: {
    messages: { role: string; content: string }[];
  }) => {
    openAi.prompts.push(messages.map(({ content }) => content).join("\n"));
    return { choices: [{ message: { content: "### Mocked report" } }] };
  },
}));

vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create: openAi.create } };
  },
}));
vi.mock("@/app/_lib/auth", async () =>
  (await import("../helpers/session")).mockAuthModule(),
);

const { db } = await import("@/app/_lib/prisma");
const { generateAiReport } = await import(
  "@/app/(home)/_actions/generate-ai-report"
);

const PREMIUM = "test_report_premium";
const BASIC = "test_report_basic";
const OTHER = "test_report_other";
const USERS = [PREMIUM, BASIC, OTHER];

const month = "03";
const year = "2025";

beforeEach(async () => {
  resetSession();
  openAi.prompts = [];
  vi.stubEnv("OPENAI_API_KEY", "sk-test-not-a-real-key");
  await deleteTestTransactions(db, USERS);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await deleteTestTransactions(db, USERS);
  await db.$disconnect();
});

describe("generateAiReport", () => {
  it("only sends the user's transactions of the month to OpenAI", async () => {
    await createTestTransaction(db, {
      userId: PREMIUM,
      amount: 111.11,
      date: new Date(2025, 2, 10, 12),
    });
    await createTestTransaction(db, {
      userId: PREMIUM,
      amount: 333.33,
      date: new Date(2025, 2, 31, 20),
    });
    await createTestTransaction(db, {
      userId: PREMIUM,
      amount: 222.22,
      date: new Date(2025, 3, 1, 9),
    });
    await createTestTransaction(db, {
      userId: OTHER,
      amount: 999.99,
      date: new Date(2025, 2, 10, 12),
    });

    signInAs(PREMIUM, "premium");
    const report = await generateAiReport({ month, year });

    expect(report).toBe("### Mocked report");
    expect(openAi.prompts).toHaveLength(1);
    const [prompt] = openAi.prompts;
    expect(prompt).toContain("111.11");
    // Last day of the month is included.
    expect(prompt).toContain("333.33");
    // Next month and other users are not.
    expect(prompt).not.toContain("222.22");
    expect(prompt).not.toContain("999.99");
  });

  it("is refused for basic users", async () => {
    signInAs(BASIC);
    await expect(generateAiReport({ month, year })).rejects.toThrow(
      /premium plan/,
    );
    expect(openAi.prompts).toHaveLength(0);
  });

  it("is refused for anonymous requests", async () => {
    await expect(generateAiReport({ month, year })).rejects.toThrow(
      "Unauthorized",
    );
  });

  it("validates month and year", async () => {
    signInAs(PREMIUM, "premium");
    await expect(
      generateAiReport({ month: "13", year: "2025" }),
    ).rejects.toThrow();
    expect(openAi.prompts).toHaveLength(0);
  });

  it("returns the sample report without an OpenAI key", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    signInAs(PREMIUM, "premium");
    const report = await generateAiReport({ month, year });
    expect(report).toContain("Relatório de Finanças Pessoais");
    expect(openAi.prompts).toHaveLength(0);
  }, 10_000);
});
