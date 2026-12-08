"use client";

import { Eye, FileText, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DeleteDocumentDialog } from "@/components/documents/DeleteDocumentDialog";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import type { DocumentAccessRole, DocumentDTO } from "@/types";

const roleStyles: Record<DocumentAccessRole, string> = {
  owner: "bg-brand-50 text-brand-700",
  editor: "bg-emerald-50 text-emerald-700",
  viewer: "bg-slate-100 text-slate-600",
};

const roleLabels: Record<DocumentAccessRole, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

function RoleIcon({ role }: { role: DocumentAccessRole }) {
  if (role === "owner") return <ShieldCheck className="size-3" />;
  if (role === "editor") return <Pencil className="size-3" />;
  return <Eye className="size-3" />;
}

export function DocumentCard({ document }: { document: DocumentDTO }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isOwner = document.role === "owner";

  return (
    <div className="group relative flex h-full flex-col">
      <Link
        href={`/document/${document.id}`}
        className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <div className="flex items-start justify-between">
          <span className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-brand-50 group-hover:text-brand-600">
            <FileText className="size-5" strokeWidth={2} />
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
              roleStyles[document.role],
              isOwner && "mr-7",
            )}
          >
            <RoleIcon role={document.role} />
            {roleLabels[document.role]}
          </span>
        </div>

        <h3 className="mt-4 line-clamp-2 text-sm font-semibold text-slate-900">
          {document.title}
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          {isOwner
            ? "Owned by you"
            : `Shared by ${document.ownerName}`}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>Edited {formatDate(document.updatedAt)}</span>
          <span className="shrink-0 font-medium text-brand-600 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
            Open →
          </span>
        </div>
      </Link>

      {isOwner ? (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${document.title}`}
          title="Delete document"
          className="absolute right-2.5 top-2.5 z-10 rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
        >
          <Trash2 className="size-4" />
        </button>
      ) : null}

      {confirmOpen ? (
        <DeleteDocumentDialog
          documentId={document.id}
          title={document.title}
          onClose={() => setConfirmOpen(false)}
          onDeleted={() => {
            setConfirmOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
