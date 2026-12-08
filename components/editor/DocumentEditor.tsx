"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Circle,
  Eye,
  Loader2,
  LogOut,
  Pencil,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { DeleteDocumentDialog } from "@/components/documents/DeleteDocumentDialog";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { FontSize } from "@/components/editor/extensions/font-size";
import { ShareModal } from "@/components/sharing/ShareModal";
import { Avatar } from "@/components/ui/Avatar";
import { formatWordCount } from "@/lib/utils/format";
import type {
  DocumentAccessRole,
  DocumentDTO,
  PublicUser,
} from "@/types";
import { MAX_TITLE_LENGTH } from "@/types";

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

interface DocumentEditorProps {
  initialDocument: DocumentDTO;
  user: PublicUser;
}

export function DocumentEditor({
  initialDocument,
  user,
}: DocumentEditorProps) {
  const role = initialDocument.role;
  const canEdit = role === "owner" || role === "editor";
  const canRename = role === "owner";
  const canShare = role === "owner";

  const [title, setTitle] = useState(initialDocument.title);
  const [draftTitle, setDraftTitle] = useState(initialDocument.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleSaving, setTitleSaving] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [accessLost, setAccessLost] = useState(false);

  const router = useRouter();

  const latest = useRef({
    content: initialDocument.content,
  });
  const editVersion = useRef(0);
  const savedVersion = useRef(0);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    if (!canEdit) return;

    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }

    if (saving.current) {
      return;
    }

    if (editVersion.current <= savedVersion.current) {
      return;
    }

    const version = editVersion.current;
    const payload = { content: latest.current.content };

    saving.current = true;
    setSaveStatus("saving");

    let succeeded = false;

    try {
      const response = await fetch(`/api/documents/${initialDocument.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 403) {
        setAccessLost(true);
        setSaveStatus("error");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to save document");
      }

      savedVersion.current = version;
      succeeded = true;
    } catch {
      setSaveStatus("error");
    } finally {
      saving.current = false;
    }

    if (succeeded) {
      if (editVersion.current > savedVersion.current) {
        void flushRef.current();
      } else {
        setSaveStatus("saved");
      }
    }
  }, [initialDocument.id, canEdit]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const scheduleSave = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
    }

    timer.current = setTimeout(() => {
      timer.current = null;
      void flushRef.current();
    }, 900);
  }, []);

  const markDirty = useCallback(() => {
    editVersion.current += 1;
    setSaveStatus("unsaved");
    scheduleSave();
  }, [scheduleSave]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      FontSize,
    ],
    content: initialDocument.content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "tiptap",
        "aria-label": "Document content",
        "aria-readonly": canEdit ? "false" : "true",
      },
    },
    onUpdate: ({ editor: current }) => {
      if (!canEdit) return;
      latest.current = {
        content: current.getJSON(),
      };
      markDirty();
    },
  });

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
      if (canEdit && editVersion.current > savedVersion.current) {
        void flushRef.current();
      }
    };
  }, [canEdit]);

  const wordCount =
    useEditorState({
      editor,
      selector: ({ editor: current }) => {
        if (!current || !current.isInitialized) return 0;
        const text = current.getText().trim();
        return text ? text.split(/\s+/).length : 0;
      },
    }) ?? 0;

  function startTitleEdit() {
    if (!canRename || titleSaving) return;
    setDraftTitle(title);
    setTitleError(null);
    setEditingTitle(true);
  }

  function cancelTitleEdit() {
    if (titleSaving) return;
    setDraftTitle(title);
    setTitleError(null);
    setEditingTitle(false);
  }

  async function saveTitle() {
    if (!canRename || titleSaving) return;

    const nextTitle = draftTitle.trim();

    if (!nextTitle) {
      setTitleError("Title cannot be empty.");
      return;
    }

    if (nextTitle === title) {
      setDraftTitle(title);
      setTitleError(null);
      setEditingTitle(false);
      return;
    }

    setTitleSaving(true);
    setTitleError(null);

    try {
      const response = await fetch(`/api/documents/${initialDocument.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nextTitle }),
      });

      const payload = (await response.json().catch(() => null)) as {
        document?: { title?: string };
        error?: string;
      } | null;

      if (response.status === 403) {
        setAccessLost(true);
      }

      if (!response.ok) {
        throw new Error(payload?.error ?? "Unable to rename document");
      }

      const savedTitle = payload?.document?.title ?? nextTitle;
      setTitle(savedTitle);
      setDraftTitle(savedTitle);
      setEditingTitle(false);
    } catch (renameError) {
      setTitleError(
        renameError instanceof Error
          ? renameError.message
          : "Unable to rename document",
      );
    } finally {
      setTitleSaving(false);
    }
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void saveTitle();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      cancelTitleEdit();
    }
  }

  async function signOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      router.replace("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
          <Link
            href="/dashboard"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            aria-label="Back to dashboard"
            title="Back to dashboard"
          >
            <ArrowLeft className="size-4" />
          </Link>

          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {editingTitle ? (
              <>
                <input
                  value={draftTitle}
                  onChange={(event) => {
                    setDraftTitle(event.target.value);
                    if (titleError) setTitleError(null);
                  }}
                  onKeyDown={handleTitleKeyDown}
                  maxLength={MAX_TITLE_LENGTH}
                  autoFocus
                  aria-label="Document title"
                  aria-invalid={titleError ? true : undefined}
                  placeholder="Untitled document"
                  className="w-full min-w-0 max-w-xl truncate rounded-md border border-brand-400 bg-white px-2 py-1 text-sm font-semibold text-slate-900 outline-none ring-2 ring-brand-100"
                />

                <button
                  type="button"
                  onClick={() => void saveTitle()}
                  disabled={titleSaving || !draftTitle.trim()}
                  aria-label="Save title"
                  title="Save title"
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-emerald-700 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-40"
                >
                  {titleSaving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={cancelTitleEdit}
                  disabled={titleSaving}
                  aria-label="Cancel title editing"
                  title="Cancel"
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-40"
                >
                  <X className="size-4" />
                </button>
              </>
            ) : (
              <>
                <h1
                  className="min-w-0 truncate px-2 text-sm font-semibold text-slate-900"
                  title={title}
                >
                  {title}
                </h1>

                {canRename ? (
                  <button
                    type="button"
                    onClick={startTitleEdit}
                    aria-label="Rename document"
                    title="Rename document"
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                ) : null}

                <RoleBadge role={role} />
              </>
            )}
          </div>

          {canEdit && !editingTitle ? (
            <span aria-live="polite" className="shrink-0">
              <SaveIndicator status={saveStatus} onRetry={() => void flush()} />
            </span>
          ) : null}

          {canShare ? (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              aria-label="Delete document"
              title="Delete document"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
            >
              <Trash2 className="size-4" />
            </button>
          ) : null}

          {canShare ? (
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label="Share document"
              title="Share document"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:px-3"
            >
              <Share2 className="size-4" />
              <span className="hidden sm:inline">Share</span>
            </button>
          ) : null}

          <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 md:flex">
            <Avatar name={user.name} className="size-7 text-[11px]" />
            <div className="leading-tight">
              <p className="text-xs font-medium text-slate-900">{user.name}</p>
              <p className="text-[11px] text-slate-500">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-50"
          >
            {signingOut ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
          </button>
        </div>

        {canEdit ? <EditorToolbar editor={editor} /> : null}
      </header>

      <main className="flex-1 px-2 py-6 sm:px-6 lg:py-10">
        {accessLost ? (
          <div
            role="alert"
            className="mx-auto mb-4 flex w-full max-w-3xl items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>
              Your access to this document may have changed. Your latest changes
              were not saved. Refresh the page to continue.
            </span>
          </div>
        ) : null}

        {titleError ? (
          <div
            role="alert"
            className="mx-auto mb-4 flex w-full max-w-3xl items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{titleError}</span>
          </div>
        ) : null}

        <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white px-6 py-10 shadow-sm sm:px-14 sm:py-14">
          <EditorContent editor={editor} />
        </div>

        <div className="mx-auto mt-3 flex w-full max-w-3xl items-center justify-between px-1 text-xs text-slate-500">
          <span>{formatWordCount(wordCount)}</span>
          <span>
            {canEdit ? "Autosaves as you type" : "Read-only access"}
          </span>
        </div>
      </main>

      {canShare && shareOpen ? (
        <ShareModal
          documentId={initialDocument.id}
          documentTitle={title}
          onClose={() => setShareOpen(false)}
        />
      ) : null}

      {canShare && deleteOpen ? (
        <DeleteDocumentDialog
          documentId={initialDocument.id}
          title={title || "Untitled document"}
          onClose={() => setDeleteOpen(false)}
          onDeleted={() => {
            router.push("/dashboard");
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function RoleBadge({ role }: { role: DocumentAccessRole }) {
  if (role === "owner") {
    return (
      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 sm:inline-flex">
        <ShieldCheck className="size-3" />
        Owner
      </span>
    );
  }

  if (role === "editor") {
    return (
      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 sm:inline-flex">
        <Pencil className="size-3" />
        Can edit
      </span>
    );
  }

  return (
    <span className="hidden shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-flex">
      <Eye className="size-3" />
      View only
    </span>
  );
}

function SaveIndicator({
  status,
  onRetry,
}: {
  status: SaveStatus;
  onRetry: () => void;
}) {
  if (status === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Loader2 className="size-3.5 animate-spin" />
        Saving…
      </span>
    );
  }

  if (status === "unsaved") {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Circle className="size-2.5 fill-amber-400 text-amber-400" />
        Unsaved
      </span>
    );
  }

  if (status === "error") {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-red-600">
        <AlertCircle className="size-3.5" />
        <span className="hidden sm:inline">Save failed</span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
        >
          Retry
        </button>
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
      <Check className="size-3.5" />
      Saved
    </span>
  );
}
