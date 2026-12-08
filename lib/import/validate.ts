import {
  isSupportedImportFileName,
  MAX_IMPORT_BYTES,
} from "@/lib/import/constants";

export interface ImportContentProblem {
  status: number;
  message: string;
}

export function isProbablyBinary(text: string): boolean {
  if (text.includes("\u0000")) {
    return true;
  }

  const sample = text.slice(0, 4000);
  let controlCharacters = 0;

  for (const character of sample) {
    const code = character.codePointAt(0) ?? 0;
    const isAllowedWhitespace = code === 9 || code === 10 || code === 13;

    if ((code < 32 && !isAllowedWhitespace) || code === 127) {
      controlCharacters += 1;
    }
  }

  return controlCharacters > Math.max(2, sample.length * 0.01);
}

/**
 * Server-side content checks shared by the import API and its unit tests.
 * Returns the first problem, or null when the content is importable.
 */
export function validateImportContent(
  fileName: string,
  content: string,
): ImportContentProblem | null {
  if (!isSupportedImportFileName(fileName)) {
    return {
      status: 400,
      message: "Only .txt, .md, or .markdown files are supported",
    };
  }

  if (new TextEncoder().encode(content).length > MAX_IMPORT_BYTES) {
    return { status: 413, message: "File is too large (2 MB max)" };
  }

  if (!content.trim()) {
    return { status: 400, message: "The file is empty" };
  }

  if (isProbablyBinary(content)) {
    return {
      status: 400,
      message: "This file does not look like readable text",
    };
  }

  return null;
}
