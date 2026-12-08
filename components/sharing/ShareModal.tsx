"use client";

import { Check, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useDialogFocus } from "@/lib/hooks/useDialogFocus";
import type {
  CollaboratorDTO,
  PublicUser,
  ShareRole,
} from "@/types";

interface ShareData {
  owner: CollaboratorDTO;
  collaborators: CollaboratorDTO[];
}

interface ShareModalProps {
  documentId: string;
  documentTitle: string;
  onClose: () => void;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok) {
    throw new Error(data?.error ?? "Request failed");
  }

  return data as T;
}

export function ShareModal({
  documentId,
  documentTitle,
  onClose,
}: ShareModalProps) {
  const [data, setData] = useState<ShareData | null>(null);
  const [users, setUsers] = useState<PublicUser[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<ShareRole>("viewer");
  const [inviting, setInviting] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(dialogRef, closeButtonRef);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetchJson<ShareData>(`/api/documents/${documentId}/shares`),
      fetchJson<{ users: PublicUser[] }>("/api/auth/users"),
    ])
      .then(([shareData, userData]) => {
        if (!active) return;
        setData(shareData);
        setUsers(userData.users);
      })
      .catch(() => {
        if (active) setLoadError("Unable to load sharing settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [documentId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !inviting &&
        !pendingUserId
      ) {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, inviting, pendingUserId]);

  const availableUsers = useMemo(() => {
    if (!data || !users) return [];

    const takenIds = new Set([
      data.owner.userId,
      ...data.collaborators.map((collaborator) => collaborator.userId),
    ]);

    return users.filter((user) => !takenIds.has(user.id));
  }, [data, users]);

  async function refreshCollaborators() {
    const next = await fetchJson<ShareData>(
      `/api/documents/${documentId}/shares`,
    );
    setData(next);
  }

  async function retryLoad() {
    setLoading(true);
    setLoadError(null);

    try {
      const [shareData, userData] = await Promise.all([
        fetchJson<ShareData>(`/api/documents/${documentId}/shares`),
        fetchJson<{ users: PublicUser[] }>("/api/auth/users"),
      ]);
      setData(shareData);
      setUsers(userData.users);
    } catch {
      setLoadError("Unable to load sharing settings.");
    } finally {
      setLoading(false);
    }
  }

  async function invite() {
    if (!selectedUserId || inviting) return;

    setInviting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId, role: selectedRole }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Unable to share document");
      }

      await refreshCollaborators();
      setSelectedUserId("");
      setSuccess("Access granted.");
    } catch (inviteError) {
      setError(
        inviteError instanceof Error
          ? inviteError.message
          : "Unable to share document",
      );
    } finally {
      setInviting(false);
    }
  }

  async function changeRole(userId: string, role: ShareRole) {
    if (pendingUserId) return;

    setPendingUserId(userId);
    setConfirmRevokeId(null);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${userId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        },
      );

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Unable to change role");
      }

      await refreshCollaborators();
      setSuccess("Role updated.");
    } catch (roleError) {
      setError(
        roleError instanceof Error
          ? roleError.message
          : "Unable to change role",
      );
    } finally {
      setPendingUserId(null);
    }
  }

  async function revoke(userId: string) {
    if (pendingUserId) return;

    setPendingUserId(userId);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${userId}`,
        { method: "DELETE" },
      );

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Unable to revoke access");
      }

      await refreshCollaborators();
      setConfirmRevokeId(null);
      setSuccess("Access revoked.");
    } catch (revokeError) {
      setError(
        revokeError instanceof Error
          ? revokeError.message
          : "Unable to revoke access",
      );
    } finally {
      setPendingUserId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={inviting || pendingUserId ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        tabIndex={-1}
        className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="share-dialog-title"
              className="text-base font-semibold text-slate-900"
            >
              Share document
            </h2>
            <p className="truncate text-xs text-slate-500">{documentTitle}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
              <Spinner /> Loading sharing settings…
            </div>
          ) : loadError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => void retryLoad()}
                className="mt-2 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
              >
                Try again
              </button>
            </div>
          ) : data ? (
            <div className="space-y-5">
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Invite a demo user
                </h3>
                {availableUsers.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">
                    Everyone available already has access.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      value={selectedUserId}
                      onChange={(event) =>
                        setSelectedUserId(event.target.value)
                      }
                      aria-label="Select user to share with"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      <option value="">Choose a person…</option>
                      {availableUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.email})
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedRole}
                      onChange={(event) =>
                        setSelectedRole(event.target.value as ShareRole)
                      }
                      aria-label="Access level"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                    </select>

                    <Button
                      onClick={invite}
                      disabled={!selectedUserId || inviting}
                    >
                      {inviting ? (
                        <Spinner className="border-white/40 border-t-white" />
                      ) : null}
                      Invite
                    </Button>
                  </div>
                )}
              </section>

              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  People with access
                </h3>

                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <Avatar
                      name={data.owner.name}
                      className="size-8 text-[11px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {data.owner.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {data.owner.email}
                      </p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                      Owner
                    </span>
                  </div>

                  {data.collaborators.length === 0 ? (
                    <p className="px-3 py-4 text-sm text-slate-500">
                      No collaborators yet. Invite someone above.
                    </p>
                  ) : (
                    data.collaborators.map((collaborator) => {
                      const confirming =
                        confirmRevokeId === collaborator.userId;

                      return (
                        <div
                          key={collaborator.userId}
                          className="flex items-start gap-3 px-3 py-2.5"
                        >
                          <Avatar
                            name={collaborator.name}
                            className="size-8 text-[11px]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {collaborator.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {collaborator.email}
                            </p>

                            {confirming ? (
                              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                <span className="text-slate-500">
                                  Remove access?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmRevokeId(null);
                                    void revoke(collaborator.userId);
                                  }}
                                  className="rounded-md bg-red-600 px-2 py-1 font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
                                >
                                  Revoke
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeId(null)}
                                  className="rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : null}
                          </div>

                          {confirming ? null : pendingUserId ===
                            collaborator.userId ? (
                            <Spinner />
                          ) : (
                            <div className="flex shrink-0 items-center gap-1.5">
                              <select
                                value={collaborator.role}
                                onChange={(event) =>
                                  void changeRole(
                                    collaborator.userId,
                                    event.target.value as ShareRole,
                                  )
                                }
                                aria-label={`Role for ${collaborator.name}`}
                                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-brand-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                              >
                                <option value="viewer">Viewer</option>
                                <option value="editor">Editor</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmRevokeId(collaborator.userId);
                                  setError(null);
                                  setSuccess(null);
                                }}
                                className="rounded-md px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
                              >
                                Revoke
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </p>
              ) : null}

              {success ? (
                <p
                  role="status"
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
                >
                  <Check className="size-4" />
                  {success}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
