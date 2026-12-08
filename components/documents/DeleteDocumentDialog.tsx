"use client";

import { AlertTriangle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useDialogFocus } from "@/lib/hooks/useDialogFocus";

interface DeleteDocumentDialogProps {
  documentId: string;
  title: string;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteDocumentDialog({
  documentId,
  title,
  onClose,
  onDeleted,
}: DeleteDocumentDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(dialogRef, cancelRef);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, pending]);

  async function confirmDelete() {
    if (pending) return;

    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Unable to delete document");
      }

      onDeleted();
      onClose();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete document",
      );
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={pending ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        tabIndex={-1}
        className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close delete dialog"
          className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-50"
        >
          <X className="size-4" />
        </button>

        <span className="flex size-10 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="size-5" />
        </span>

        <h2
          id="delete-dialog-title"
          className="mt-3 text-base font-semibold text-slate-900"
        >
          Delete document?
        </h2>
        <p
          id="delete-dialog-description"
          className="mt-1 text-sm text-slate-500"
        >
          “{title}” and everyone’s access will be permanently removed. This
          action cannot be undone.
        </p>

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <Button
            ref={cancelRef}
            variant="secondary"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={pending}>
            {pending ? <Spinner /> : null}
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
