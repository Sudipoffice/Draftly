"use client";

import { Check, ChevronDown, ChevronUp, LogOut, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils/cn";
import type { PublicUser } from "@/types";

interface UserMenuProps {
  user: PublicUser;
  placement?: "top" | "bottom";
}

export function UserMenu({ user, placement = "top" }: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<PublicUser[] | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not([disabled])',
      ) ?? [],
    );

    if (items.length === 0) return;

    event.preventDefault();
    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : event.key === "ArrowDown"
            ? (currentIndex + 1) % items.length
            : (currentIndex - 1 + items.length) % items.length;

    items[nextIndex]?.focus();
  }

  async function openMenu() {
    setOpen(true);

    if (users || loadingUsers) {
      return;
    }

    setLoadingUsers(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/users");

      if (!response.ok) {
        throw new Error("Unable to load demo users");
      }

      const data = (await response.json()) as { users: PublicUser[] };
      setUsers(data.users);
    } catch {
      setError("Unable to load demo users");
    } finally {
      setLoadingUsers(false);
    }
  }

  async function switchUser(userId: string) {
    if (switchingId || userId === user.id) {
      setOpen(false);
      return;
    }

    setSwitchingId(userId);
    setError(null);

    try {
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        throw new Error("Unable to switch user");
      }

      setOpen(false);
      router.refresh();
    } catch {
      setError("Unable to switch user");
    } finally {
      setSwitchingId(null);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setError(null);

    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out");
      setSigningOut(false);
    }
  }

  return (
    <div className="relative">
      {open ? (
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          className="fixed inset-0 z-30 cursor-default"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <button
        type="button"
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            void openMenu();
          }
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <Avatar name={user.name} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">
            {user.name}
          </span>
          <span className="block truncate text-xs text-slate-500">
            {user.email}
          </span>
        </span>
        {placement === "top" ? (
          <ChevronUp
            className={cn(
              "size-4 shrink-0 text-slate-400 transition-transform",
              open && "rotate-180",
            )}
          />
        ) : (
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-slate-400 transition-transform",
              open && "rotate-180",
            )}
          />
        )}
      </button>

      {open ? (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className={cn(
            "absolute z-40 w-full min-w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg",
            placement === "top"
              ? "bottom-full left-0 mb-2"
              : "right-0 top-full mt-2",
          )}
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Switch demo user
            </p>
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5">
            {loadingUsers ? (
              <div className="flex items-center gap-2 px-2.5 py-2 text-sm text-slate-500">
                <Spinner /> Loading users…
              </div>
            ) : null}

            {users?.map((candidate) => {
              const isCurrent = candidate.id === user.id;
              const isSwitching = switchingId === candidate.id;

              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => switchUser(candidate.id)}
                  disabled={switchingId !== null}
                  role="menuitem"
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-60"
                >
                  <Avatar name={candidate.name} className="size-7 text-[11px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-slate-800">
                      {candidate.name}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {candidate.email}
                    </span>
                  </span>
                  {isSwitching ? (
                    <Spinner className="size-3.5" />
                  ) : isCurrent ? (
                    <Check className="size-4 text-brand-600" />
                  ) : (
                    <RefreshCw className="size-3.5 text-slate-400" />
                  )}
                </button>
              );
            })}
          </div>

          {error ? (
            <p className="border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          ) : null}

          <div className="border-t border-slate-100 p-1.5">
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              role="menuitem"
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-60"
            >
              {signingOut ? (
                <Spinner className="size-4" />
              ) : (
                <LogOut className="size-4 text-slate-400" />
              )}
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
