import { describe, expect, it } from "vitest";
import { sanitizeAreaInput, sanitizeSearchQuery } from "../piiGuard";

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

  it("preserves Katakana prolonged marks ー while normalizing digit-adjacent ー", () => {
    expect(sanitizeAreaInput("多摩ニュータウン").sanitized).toBe("多摩ニュータウン");
    expect(sanitizeAreaInput("調布市 給水ステーション").sanitized).toBe(
      "調布市 給水ステーション",
    );

    const postal = sanitizeAreaInput("〒182ー0011");
    expect(postal.sanitized).toBe("182-0011");
    expect(postal.piiDetected).toBe(false);

    const mixed = sanitizeAreaInput("182-0011 調布市 1ー2ー3");
    expect(mixed.piiDetected).toBe(true);
    expect(mixed.sanitized).toBe("182-0011 調布市");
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

  it("handles no-hyphen JP postal, full-width US ZIP, non-existent postal, and symbol-only inputs", () => {
    const jpNoHyphen = sanitizeAreaInput("1820026");
    expect(jpNoHyphen.sanitized).toBe("182-0026");
    expect(jpNoHyphen.isPostalCode).toBe(true);
    expect(jpNoHyphen.countryHint).toBe("JP");

    const usFullWidth = sanitizeAreaInput("９８１０９");
    expect(usFullWidth.sanitized).toBe("98109");
    expect(usFullWidth.isPostalCode).toBe(true);
    expect(usFullWidth.countryHint).toBe("US");

    const nonexistent = sanitizeAreaInput("999-9999");
    expect(nonexistent.sanitized).toBe("999-9999");
    expect(nonexistent.isPostalCode).toBe(true);
    expect(nonexistent.countryHint).toBe("JP");

    const symbolsOnly = sanitizeAreaInput("/// --- ...");
    expect(symbolsOnly.sanitized).toBe("");
  });
});

describe("sanitizeSearchQuery", () => {
  it("preserves Katakana ー, 1月, and queries longer than 64 chars up to 200 chars", () => {
    const query =
      "調布市 災害時給水ステーション ハザードマップ 福祉センター 1月 最低気温 一次避難所 深大寺北町 " +
      "東京都防災マップ 風水害時の避難所一覧";
    expect(query.length).toBeGreaterThan(64);
    expect(sanitizeSearchQuery(query)).toBe(query);
  });

  it("caps query length to 200 chars", () => {
    const long = "調布市 災害時給水ステーション ".repeat(20);
    expect(sanitizeSearchQuery(long).length).toBeLessThanOrEqual(200);
  });

  it("strips emails, phones, JP chome/lot numbers, and US street/apt patterns", () => {
    expect(
      sanitizeSearchQuery(
        "調布市 深大寺北町 2丁目3番4号 1-2-3 user@example.com 090-1234-5678 給水ステーション",
      ),
    ).toBe("調布市 深大寺北町 給水ステーション");

    expect(
      sanitizeSearchQuery("Seattle 123 Main St Apt 4B #501 emergency shelter"),
    ).toBe("Seattle emergency shelter");
  });
});

