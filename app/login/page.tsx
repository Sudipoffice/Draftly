import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { LoginPanel } from "@/components/auth/LoginPanel";
import { Brand } from "@/components/layout/Brand";
import { getCurrentUser } from "@/lib/auth/current-user";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Brand />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900">
            Welcome to Draftly
          </h1>
          <p className="mt-1.5 max-w-xs text-sm text-slate-500">
            A lightweight document editor. Choose a demo account to continue.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Demo accounts
          </p>
          <LoginPanel />
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Draftly · Take-home build for Ajaia LLC
        </p>
      </div>
    </main>
  );
}
