import { describe, expect, it } from "vitest";
import { formatCurrency } from "@/app/_utils/currency";

// Intl uses a non-breaking space between "R$" and the value.
const normalize = (value: string) => value.replace(/\s/g, " ");

describe("formatCurrency", () => {
  it("formats values as Brazilian reais", () => {
    expect(normalize(formatCurrency(1234.5))).toBe("R$ 1.234,50");
  });

  it("formats zero", () => {
    expect(normalize(formatCurrency(0))).toBe("R$ 0,00");
  });

  it("rounds to cents", () => {
    expect(normalize(formatCurrency(10.005))).toMatch(/^R\$ 10,0[01]$/);
    expect(normalize(formatCurrency(99.999))).toBe("R$ 100,00");
  });

  it("formats negative values", () => {
    expect(normalize(formatCurrency(-50))).toBe("-R$ 50,00");
  });

  it("uses thousand separators for large values", () => {
    expect(normalize(formatCurrency(1_000_000))).toBe("R$ 1.000.000,00");
  });
});
