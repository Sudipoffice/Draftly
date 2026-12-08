"use client";

import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { LoginForm } from "@/components/auth/LoginForm";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import type { PublicUser } from "@/types";

async function fetchDemoUsers(): Promise<PublicUser[]> {
  const response = await fetch("/api/auth/users");

  if (!response.ok) {
    throw new Error("Unable to load demo users");
  }

  const data = (await response.json()) as { users: PublicUser[] };
  return data.users;
}

export function LoginPanel() {
  const router = useRouter();
  const [users, setUsers] = useState<PublicUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    fetch("/api/auth/session")
      .then((response) => response.json())
      .then((data: { user: PublicUser | null }) => {
        if (active && data.user) {
          router.replace("/dashboard");
        }
      })
      .catch(() => {
        /* Session check is best-effort; the form still works. */
      });

    fetchDemoUsers()
      .then((demoUsers) => {
        if (active) {
          setUsers(demoUsers);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load demo accounts. Please try again.");
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  function retry() {
    setLoading(true);
    setError(null);

    fetchDemoUsers()
      .then((demoUsers) => setUsers(demoUsers))
      .catch(() => setError("Unable to load demo accounts. Please try again."))
      .finally(() => setLoading(false));
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center">
        <AlertCircle className="mx-auto size-6 text-red-500" />
        <p className="mt-2 text-sm text-red-700">{error}</p>
        <Button
          variant="secondary"
          onClick={retry}
          disabled={loading}
          className="mt-4"
        >
          {loading ? <Spinner /> : null}
          Retry
        </Button>
      </div>
    );
  }

  if (!users) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-10 text-sm text-slate-500">
        <Spinner /> Loading demo accounts…
      </div>
    );
  }

  return <LoginForm users={users} />;
}
