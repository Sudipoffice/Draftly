import { Brand } from "@/components/layout/Brand";
import {
  MobileNav,
  Sidebar,
  type SidebarSection,
} from "@/components/layout/Sidebar";
import { UserMenu } from "@/components/layout/UserMenu";
import type { PublicUser } from "@/types";

interface DashboardShellProps {
  user: PublicUser;
  active: SidebarSection;
  children: React.ReactNode;
}

export function DashboardShell({ user, active, children }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-slate-900 focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-brand-600"
      >
        Skip to content
      </a>

      <Sidebar user={user} active={active} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <Brand className="shrink-0" />
          <div className="w-40 sm:w-52">
            <UserMenu user={user} placement="bottom" />
          </div>
        </header>

        <MobileNav active={active} />

        <main id="main-content" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
