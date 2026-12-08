export const DEFAULT_DOCUMENT_TITLE_PREFIX = "Untitled document";

const DEFAULT_TITLE_PATTERN = /^Untitled document (\d+)$/i;

export function parseDefaultDocumentTitle(title: string): number | null {
  const match = title.trim().match(DEFAULT_TITLE_PATTERN);

  if (!match) return null;

  const value = Number.parseInt(match[1], 10);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function nextDefaultDocumentTitle(titles: Iterable<string>): string {
  const used = new Set<number>();

  for (const title of titles) {
    const value = parseDefaultDocumentTitle(title);
    if (value !== null) used.add(value);
  }

  let candidate = 1;
  while (used.has(candidate)) {
    candidate += 1;
  }

  return `${DEFAULT_DOCUMENT_TITLE_PREFIX} ${candidate}`;
}
