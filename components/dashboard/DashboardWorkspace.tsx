"use client";

import { FilePlus2, FileText, Search, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import { DocumentCard } from "@/components/dashboard/DocumentCard";
import { ImportDialog } from "@/components/import/ImportDialog";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import type { DocumentDTO, PublicUser } from "@/types";

type DashboardView = "home" | "mine" | "shared";

interface DashboardWorkspaceProps {
  user: PublicUser;
  owned: DocumentDTO[];
  shared: DocumentDTO[];
  view: DashboardView;
}

export function DashboardWorkspace({
  user,
  owned,
  shared,
  view,
}: DashboardWorkspaceProps) {
  const router = useRouter();
  const creatingRef = useRef(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const documents = useMemo(() => {
    const source =
      view === "shared" ? shared : view === "mine" ? owned : [...owned, ...shared];

    return [...source].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }, [view, owned, shared]);

  const filteredDocuments = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return documents;

    return documents.filter((document) => {
      const haystack = `${document.title} ${document.ownerName}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [documents, query]);

  async function createNewDocument() {
    if (creatingRef.current) return;

    creatingRef.current = true;
    setCreating(true);
    setError(null);

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Unable to create document");
      }

      const data = (await response.json()) as { document: DocumentDTO };
      router.push(`/document/${data.document.id}`);
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Unable to create document",
      );
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  const isShared = view === "shared";
  const heading = isShared
    ? "Shared With Me"
    : view === "mine"
      ? "My Documents"
      : `Welcome back, ${user.name}`;
  const subtitle = isShared
    ? "Documents other people have shared with you."
    : view === "mine"
      ? "Every document you own, in one place."
      : "Here is what you have been working on.";
  const sectionTitle = isShared
    ? "Shared with you"
    : view === "mine"
      ? "All documents"
      : "Recent documents";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {heading}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>

        {isShared ? null : (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              variant="secondary"
              onClick={() => setImportOpen(true)}
              disabled={creating}
              className="w-full sm:w-auto"
            >
              <Upload className="size-4" />
              Import File
            </Button>
            <Button
              onClick={createNewDocument}
              disabled={creating}
              className="w-full sm:w-auto"
            >
              {creating ? (
                <Spinner className="border-white/40 border-t-white" />
              ) : (
                <FilePlus2 className="size-4" />
              )}
              New Document
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search documents…"
            aria-label="Search documents"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 shadow-sm outline-none transition-colors placeholder:text-slate-500 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      <section className="mt-8">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            {sectionTitle}
          </h2>
          <span className="text-xs text-slate-500">
            {filteredDocuments.length}{" "}
            {filteredDocuments.length === 1 ? "document" : "documents"}
          </span>
        </div>

        {documents.length === 0 ? (
          isShared ? (
            <EmptyState
              title="Nothing shared with you yet"
              description="When someone shares a document with you, it will show up here."
            />
          ) : (
            <EmptyState
              title="No documents yet"
              description="Create your first document to start writing. Your work saves automatically."
              onCreate={createNewDocument}
              onImport={() => setImportOpen(true)}
              creating={creating}
            />
          )
        ) : filteredDocuments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Search className="mx-auto size-6 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-slate-900">
              No matches for “{query}”
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try a different search term.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredDocuments.map((document) => (
              <DocumentCard key={document.id} document={document} />
            ))}
          </div>
        )}
      </section>

      {importOpen ? (
        <ImportDialog onClose={() => setImportOpen(false)} />
      ) : null}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  onCreate?: () => void;
  onImport?: () => void;
  creating?: boolean;
}

function EmptyState({
  title,
  description,
  onCreate,
  onImport,
  creating = false,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <FileText className="size-6" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-slate-500">{description}</p>
      {onCreate ? (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button onClick={onCreate} disabled={creating}>
            {creating ? (
              <Spinner className="border-white/40 border-t-white" />
            ) : (
              <FilePlus2 className="size-4" />
            )}
            New Document
          </Button>
          {onImport ? (
            <Button variant="secondary" onClick={onImport} disabled={creating}>
              <Upload className="size-4" />
              Import File
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
