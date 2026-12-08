import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DocumentEditor } from "@/components/editor/DocumentEditor";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDocumentForUser } from "@/lib/services/documents";
import { documentIdSchema } from "@/lib/validation/schemas";

export const instant = false;

export const metadata: Metadata = {
  title: "Document",
};

interface DocumentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const idResult = documentIdSchema.safeParse(id);

  if (!idResult.success) {
    notFound();
  }

  const result = await getDocumentForUser(idResult.data, user);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status === "forbidden") {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Lock className="size-6" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-slate-900">
            You do not have access
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            This document is private. Ask its owner to share it with you.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <DocumentEditor initialDocument={result.document} user={user} />
  );
}
