"use client";

import { FolderOpen, Home, Users } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/layout/Brand";
import { UserMenu } from "@/components/layout/UserMenu";
import { cn } from "@/lib/utils/cn";
import type { PublicUser } from "@/types";

export type SidebarSection = "home" | "documents" | "shared";

interface SidebarProps {
  user: PublicUser;
  active: SidebarSection;
}

export function Sidebar({ user, active }: SidebarProps) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
      <div className="px-5 py-5">
        <Link href="/dashboard" className="inline-flex">
          <Brand />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        <SidebarLink
          href="/dashboard"
          label="Home"
          icon={<Home className="size-4" />}
          current={active === "home"}
        />
        <SidebarLink
          href="/dashboard?view=mine"
          label="My Documents"
          icon={<FolderOpen className="size-4" />}
          current={active === "documents"}
        />
        <SidebarLink
          href="/dashboard?view=shared"
          label="Shared With Me"
          icon={<Users className="size-4" />}
          current={active === "shared"}
        />
      </nav>

      <div className="border-t border-slate-200 p-3">
        <UserMenu user={user} />
      </div>
    </aside>
  );
}

export function MobileNav({ active }: { active: SidebarSection }) {
  return (
    <nav
      aria-label="Primary"
      className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 lg:hidden"
    >
      <MobileNavLink
        href="/dashboard"
        label="Home"
        icon={<Home className="size-4" />}
        current={active === "home"}
      />
      <MobileNavLink
        href="/dashboard?view=mine"
        label="My Documents"
        icon={<FolderOpen className="size-4" />}
        current={active === "documents"}
      />
      <MobileNavLink
        href="/dashboard?view=shared"
        label="Shared"
        icon={<Users className="size-4" />}
        current={active === "shared"}
      />
    </nav>
  );
}

interface MobileNavLinkProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  current: boolean;
}

function MobileNavLink({ href, label, icon, current }: MobileNavLinkProps) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        current
          ? "bg-brand-50 text-brand-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}

interface SidebarLinkProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  current: boolean;
}

function SidebarLink({ href, label, icon, current }: SidebarLinkProps) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        current
          ? "bg-brand-50 text-brand-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}
