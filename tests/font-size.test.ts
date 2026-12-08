import { describe, expect, it } from "vitest";

import {
  DEFAULT_FONT_SIZE,
  FONT_SIZE_OPTIONS,
  fontSizeCssValue,
  isAllowedFontSize,
  normalizeFontSize,
} from "@/lib/editor/font-size";

describe("font size allowlist", () => {
  it("exposes only the predefined sizes", () => {
    expect([...FONT_SIZE_OPTIONS]).toEqual([12, 14, 16, 18, 20, 24, 28, 32]);
    expect(DEFAULT_FONT_SIZE).toBe(16);
  });

  it("accepts only allowed numeric sizes", () => {
    for (const size of FONT_SIZE_OPTIONS) {
      expect(isAllowedFontSize(size)).toBe(true);
      expect(normalizeFontSize(size)).toBe(size);
      expect(normalizeFontSize(`${size}px`)).toBe(size);
    }

    for (const value of [10, 15, 17, 100, 0, -12, 16.5, "16", "16pt", "x"]) {
      expect(isAllowedFontSize(value)).toBe(false);
      expect(normalizeFontSize(value)).toBeNull();
    }
  });

  it("normalizes supported CSS pixel strings", () => {
    expect(normalizeFontSize(" 20px ")).toBe(20);
    expect(normalizeFontSize("24PX")).toBe(24);
  });

  it("rejects arbitrary CSS and non-pixel units", () => {
    for (const value of [
      "20px; background: url(x)",
      "20px 30px",
      "calc(16px)",
      "1rem",
      "20%",
      "",
      null,
      undefined,
      {},
      [],
    ]) {
      expect(normalizeFontSize(value)).toBeNull();
      expect(fontSizeCssValue(value)).toBeNull();
    }
  });

  it("renders safe CSS values for allowed sizes", () => {
    expect(fontSizeCssValue(12)).toBe("12px");
    expect(fontSizeCssValue("32px")).toBe("32px");
    expect(fontSizeCssValue(21)).toBeNull();
  });
});
