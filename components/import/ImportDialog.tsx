"use client";

import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useDialogFocus } from "@/lib/hooks/useDialogFocus";
import {
  IMPORT_ACCEPT,
  IMPORT_FORMATS_LABEL,
  IMPORT_SIZE_LABEL,
  isSupportedImportFileName,
  MAX_IMPORT_BYTES,
} from "@/lib/import/constants";
import { cn } from "@/lib/utils/cn";

type ImportStatus = "idle" | "importing" | "success";

interface ImportDialogProps {
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileProblem(file: File): string | null {
  if (!isSupportedImportFileName(file.name)) {
    return "Only .txt, .md, or .markdown files are supported.";
  }

  if (file.size === 0) {
    return "That file is empty.";
  }

  if (file.size > MAX_IMPORT_BYTES) {
    return "That file is too large. The limit is 2 MB.";
  }

  return null;
}

export function ImportDialog({ onClose }: ImportDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ImportStatus>("idle");

  const busy = status === "importing" || status === "success";

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, busy]);

  function selectFile(candidate: File) {
    if (busy) return;

    const problem = getFileProblem(candidate);

    if (problem) {
      setFile(null);
      setError(problem);
      return;
    }

    setFile(candidate);
    setError(null);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";

    if (selected) {
      selectFile(selected);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);

    if (busy) return;

    const dropped = event.dataTransfer.files?.[0];

    if (dropped) {
      selectFile(dropped);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    if (!busy) {
      setDragging(true);
    }
  }

  async function startImport() {
    if (!file || busy) return;

    const problem = getFileProblem(file);

    if (problem) {
      setError(problem);
      return;
    }

    setStatus("importing");
    setError(null);

    try {
      const content = await file.text();

      if (!content.trim()) {
        setError("That file is empty.");
        setStatus("idle");
        return;
      }

      const response = await fetch("/api/documents/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, content }),
      });

      const data = (await response.json().catch(() => null)) as {
        document?: { id: string };
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "Unable to import file");
      }

      if (!data?.document?.id) {
        throw new Error("Unable to import file");
      }

      setStatus("success");
      const documentId = data.document.id;

      window.setTimeout(() => {
        router.push(`/document/${documentId}`);
        router.refresh();
      }, 700);
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : "Unable to import file",
      );
      setStatus("idle");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={busy ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-dialog-title"
        tabIndex={-1}
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="import-dialog-title"
              className="text-base font-semibold text-slate-900"
            >
              Import document
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Create an editable document from a text file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close import dialog"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        {status === "success" ? (
          <div
            className="flex flex-col items-center py-10 text-center"
            role="status"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="size-6" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Imported successfully
            </p>
            <p className="mt-1 max-w-xs truncate text-sm text-slate-500">
              Opening “{file?.name}”…
            </p>
          </div>
        ) : (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={IMPORT_ACCEPT}
              onChange={handleInputChange}
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
            />

            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={() => setDragging(false)}
              className={cn(
                "mt-4 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
                dragging
                  ? "border-brand-400 bg-brand-50"
                  : "border-slate-200 bg-slate-50/70",
              )}
            >
              {file ? (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left shadow-sm">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <FileText className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">
                      {file.name}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {formatBytes(file.size)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setError(null);
                    }}
                    disabled={status === "importing"}
                    aria-label="Remove selected file"
                    className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
                    <Upload className="size-5" />
                  </span>
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Drag and drop your file here
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {IMPORT_FORMATS_LABEL} · {IMPORT_SIZE_LABEL}
                  </p>
                </>
              )}

              <Button
                variant="secondary"
                onClick={() => inputRef.current?.click()}
                disabled={status === "importing"}
                className="mt-3"
              >
                {file ? "Choose a different file" : "Choose file"}
              </Button>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Plain text and Markdown are converted into an editable document.
              The original file is not stored.
            </p>

            {error ? (
              <p
                role="alert"
                className="mt-3 flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={onClose}
                disabled={status === "importing"}
              >
                Cancel
              </Button>
              <Button
                onClick={startImport}
                disabled={!file || status === "importing"}
              >
                {status === "importing" ? <Spinner /> : null}
                {status === "importing" ? "Importing…" : "Import document"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
