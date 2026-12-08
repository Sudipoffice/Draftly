export const FONT_SIZE_OPTIONS = [
  12, 14, 16, 18, 20, 24, 28, 32,
] as const;

export type FontSize = (typeof FONT_SIZE_OPTIONS)[number];

export const DEFAULT_FONT_SIZE: FontSize = 16;

export function isAllowedFontSize(value: unknown): value is FontSize {
  return (
    typeof value === "number" &&
    (FONT_SIZE_OPTIONS as readonly number[]).includes(value)
  );
}

export function normalizeFontSize(value: unknown): FontSize | null {
  if (isAllowedFontSize(value)) return value;

  if (typeof value !== "string") return null;

  const match = value.trim().match(/^(\d+)px$/i);
  if (!match) return null;

  const size = Number.parseInt(match[1], 10);
  return isAllowedFontSize(size) ? size : null;
}

export function fontSizeCssValue(value: unknown): string | null {
  const size = normalizeFontSize(value);
  return size === null ? null : `${size}px`;
}
