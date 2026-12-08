import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DashboardWorkspace } from "@/components/dashboard/DashboardWorkspace";
import { DashboardShell } from "@/components/layout/DashboardShell";
import type { SidebarSection } from "@/components/layout/Sidebar";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  listAccessibleDocuments,
  listSharedDocuments,
} from "@/lib/services/documents";
import type { DocumentDTO } from "@/types";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
};

interface DashboardPageProps {
  searchParams: Promise<{ view?: string }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { view: rawView } = await searchParams;
  const view =
    rawView === "mine" ? "mine" : rawView === "shared" ? "shared" : "home";

  let owned: DocumentDTO[] = [];
  let shared: DocumentDTO[] = [];

  if (view === "shared") {
    shared = await listSharedDocuments(user);
  } else {
    const accessible = await listAccessibleDocuments(user);
    owned = accessible.owned;
    shared = accessible.shared;
  }

  const active: SidebarSection =
    view === "mine" ? "documents" : view === "shared" ? "shared" : "home";

  return (
    <DashboardShell user={user} active={active}>
      <DashboardWorkspace
        user={user}
        owned={owned}
        shared={shared}
        view={view}
      />
    </DashboardShell>
  );
}
