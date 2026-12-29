import { describe, expect, it } from "vitest";
import { sanitizeAreaInput } from "../piiGuard";

describe("sanitizeAreaInput", () => {
  it("preserves clean Japanese postal codes without false positives", () => {
    const res = sanitizeAreaInput("182-0026");
    expect(res.sanitized).toBe("182-0026");
    expect(res.piiDetected).toBe(false);
    expect(res.isPostalCode).toBe(true);
    expect(res.countryHint).toBe("JP");
  });

  it("normalizes full-width Japanese postal codes and strips 〒", () => {
    const res = sanitizeAreaInput("〒１８２－００２６");
    expect(res.sanitized).toBe("182-0026");
    expect(res.piiDetected).toBe(false);
    expect(res.countryHint).toBe("JP");
  });

  it("strips Japanese chome, block, lot, and room numbers while keeping coarse area", () => {
    const res = sanitizeAreaInput("182-0026 東京都調布市小島町1丁目2番3号 101号室");
    expect(res.piiDetected).toBe(true);
    expect(res.sanitized).toContain("182-0026");
    expect(res.sanitized).not.toContain("1丁目");
    expect(res.sanitized).not.toContain("2番");
    expect(res.sanitized).not.toContain("101");
  });

  it("strips hyphenated Japanese lot numbers while preserving postal code", () => {
    const res = sanitizeAreaInput("182-0026 Chofu 2-14-5");
    expect(res.piiDetected).toBe(true);
    expect(res.sanitized).toBe("182-0026 Chofu");
  });

  it("preserves clean US 5-digit ZIP codes", () => {
    const res = sanitizeAreaInput("98109");
    expect(res.sanitized).toBe("98109");
    expect(res.piiDetected).toBe(false);
    expect(res.countryHint).toBe("US");
  });

  it("strips US street address and apartment unit numbers", () => {
    const res = sanitizeAreaInput("98109 123 Main St Apt 4B Seattle");
    expect(res.piiDetected).toBe(true);
    expect(res.sanitized).toContain("98109");
    expect(res.sanitized).not.toContain("123");
    expect(res.sanitized).not.toContain("Apt");
    expect(res.sanitized).not.toContain("4B");
    expect(res.sanitized).toContain("Seattle");
  });

  it("strips emails and phone numbers", () => {
    const res = sanitizeAreaInput("Chofu test@example.com 090-1234-5678");
    expect(res.piiDetected).toBe(true);
    expect(res.sanitized).toBe("Chofu");
    expect(res.sanitized).not.toContain("@");
    expect(res.sanitized).not.toContain("090");
  });

  it("handles empty and whitespace-only input safely", () => {
    expect(sanitizeAreaInput("   ").sanitized).toBe("");
    expect(sanitizeAreaInput("   ").piiDetected).toBe(false);
  });

  it("caps length to 64 chars", () => {
    const long = "Chofu ".repeat(20);
    expect(sanitizeAreaInput(long).sanitized.length).toBeLessThanOrEqual(64);
  });
});
