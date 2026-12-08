export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export const MAX_IMPORT_REQUEST_BYTES = MAX_IMPORT_BYTES * 2 + 64 * 1024;

export const IMPORT_ACCEPT =
  ".txt,.md,.markdown,text/plain,text/markdown";

export const IMPORT_FORMATS_LABEL = "TXT or Markdown (.txt, .md)";

export const IMPORT_SIZE_LABEL = "up to 2 MB";

const SUPPORTED_FILE = /\.(txt|md|markdown)$/i;
const MARKDOWN_FILE = /\.(md|markdown)$/i;

export function isSupportedImportFileName(fileName: string): boolean {
  return SUPPORTED_FILE.test(fileName);
}

export function isMarkdownFileName(fileName: string): boolean {
  return MARKDOWN_FILE.test(fileName);
}

export function titleFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").trim();
  return base || "Imported document";
}
