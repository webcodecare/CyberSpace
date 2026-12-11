"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import PageHeader from "@/components/dashboard/PageHeader";
import SkeletonTableRows from "@/components/dashboard/SkeletonTableRows";
import { formatDate } from "@/lib/format";
import { useDeleteConfirm } from "@/lib/useDeleteConfirm";
import type { Dict, Locale } from "@/lib/i18n";
import {
  useGetAllUsersQuery,
  useUpdateUserMutation,
  useDeleteUserMutation,
  type ApiUser,
} from "@/redux/fetchers/user/userApi";
import CreateAdminDialog from "./CreateAdminDialog";

function UsersHead({ t }: { t: Dict }) {
  return (
    <thead>
      <tr>
        <th>{t.dash.name}</th>
        <th>{t.dash.email}</th>
        <th>{t.dash.role}</th>
        <th>{t.dash.active}</th>
        <th>{t.dash.date}</th>
        <th>{t.dash.actions}</th>
      </tr>
    </thead>
  );
}

export default function UsersClient({
  lang,
  t,
  currentUserId,
}: {
  lang: string;
  t: Dict;
  currentUserId: number;
}) {
  const { data: users = [], isLoading } = useGetAllUsersQuery();
  const [updateUser] = useUpdateUserMutation();
  const [deleteUser, { isLoading: deleting }] = useDeleteUserMutation();

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const del = useDeleteConfirm((id: number) => deleteUser(id).unwrap());

  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) => (u.name ?? "").toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [users, search]);

  async function updateRole(id: number, role: string) {
    setUpdatingId(id);
    try {
      await updateUser({ id, role }).unwrap();
    } finally {
      setUpdatingId(null);
    }
  }

  async function toggleActive(id: number, isActive: boolean) {
    setUpdatingId(id);
    try {
      await updateUser({ id, isActive }).unwrap();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title={t.dash.users}
        subtitle="Manage user accounts, roles, and access."
        action={
          <Button type="button" size="sm" onClick={() => setOpen(true)} style={{ flexShrink: 0 }}>
            + {t.dash.createAdmin}
          </Button>
        }
      />
      <div className="dash-toolbar">
        <Input
          type="text"
          className="dash-search"
          placeholder={t.dash.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 280 }}
        />
      </div>

      {isLoading ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <UsersHead t={t} />
            <tbody>
              <SkeletonTableRows columns={["text", "text", "badge", "badge", "sm", "badge"]} />
            </tbody>
          </table>
        </div>
      ) : filtered.length === 0 ? (
        <div className="dash-empty">
          <svg
            viewBox="0 0 24 24"
            width="36"
            height="36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ opacity: 0.3 }}
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
          </svg>
          <p>{t.dash.noData}</p>
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <UsersHead t={t} />
            <tbody>
              {filtered.map((u: ApiUser) => (
                <tr key={u.id}>
                  <td>{u.name ?? "—"}</td>
                  <td>{u.email}</td>
                  <td>
                    {u.id === currentUserId ? (
                      <span className="dash-pill dash-pill--blue">{u.role}</span>
                    ) : (
                      <select
                        className="role-select"
                        value={u.role}
                        disabled={updatingId === u.id}
                        onChange={(e) => updateRole(u.id, e.target.value)}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="SALES">SALES</option>
                      </select>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`toggle-switch${u.isActive ? " toggle-switch--on" : ""}`}
                      disabled={updatingId === u.id || u.id === currentUserId}
                      onClick={() => toggleActive(u.id, !u.isActive)}
                      aria-pressed={u.isActive}
                      aria-label={u.isActive ? "Deactivate user" : "Activate user"}
                    >
                      <span className="toggle-switch__knob" />
                    </button>
                  </td>
                  <td>{formatDate(u.createdAt, lang as Locale)}</td>
                  <td>
                    {u.id !== currentUserId && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={updatingId === u.id || deleting}
                        onClick={() => del.prompt(u.id)}
                      >
                        ✕
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={del.open}
        onOpenChange={del.setOpen}
        title="Delete this user?"
        description="This action cannot be undone."
        confirmText="Delete"
        onConfirm={del.confirm}
        loading={deleting}
      />

      <CreateAdminDialog open={open} onOpenChange={setOpen} t={t} />
    </div>
  );
}
