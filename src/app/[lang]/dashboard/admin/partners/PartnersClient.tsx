"use client";

import { useState } from "react";
import {
  useGetPartnersQuery,
  useDeletePartnerMutation,
  type Partner,
} from "@/redux/fetchers/partner/partnerApi";
import SkeletonTableRows from "@/components/dashboard/SkeletonTableRows";
import PageHeader from "@/components/dashboard/PageHeader";
import DashThumb from "@/components/dashboard/DashThumb";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useDeleteConfirm } from "@/lib/useDeleteConfirm";
import type { Dict } from "@/lib/i18n";
import PartnerFormDialog from "./PartnerFormDialog";
import { hostnameOf } from "./partnerForm";

function PartnersHead({ t }: { t: Dict }) {
  return (
    <thead>
      <tr>
        <th>Logo</th>
        <th>{t.dash.name}</th>
        <th>Website</th>
        <th>{t.dash.formOrder ?? "Order"}</th>
        <th>{t.dash.formActive ?? "Active"}</th>
        <th>{t.dash.actions}</th>
      </tr>
    </thead>
  );
}

export default function PartnersClient({ t }: { t: Dict }) {
  const { data: partners = [], isLoading } = useGetPartnersQuery();
  const [deletePartner, { isLoading: deleting }] = useDeletePartnerMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partner | null>(null);
  // Bumped on every open so the dialog remounts with a fresh form.
  const [formKey, setFormKey] = useState(0);

  const del = useDeleteConfirm((id: number) => deletePartner(id).unwrap());

  function openForm(p: Partner | null) {
    setEditing(p);
    setFormKey((k) => k + 1);
    setOpen(true);
  }
  const openCreate = () => openForm(null);

  function closeAndReset() {
    setOpen(false);
    setEditing(null);
  }

  return (
    <div>
      <PageHeader
        title={t.dash.partners ?? "Partners"}
        subtitle="Manage partner logos, descriptions, and website links."
        action={
          <Button type="button" size="sm" onClick={openCreate} style={{ flexShrink: 0 }}>
            + {t.dash.add ?? "Add Partner"}
          </Button>
        }
      />

      {isLoading ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <PartnersHead t={t} />
            <tbody>
              <SkeletonTableRows columns={["thumb", "text", "text", "sm", "badge", "badge"]} />
            </tbody>
          </table>
        </div>
      ) : partners.length === 0 ? (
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
            <path d="M17 20h5v-2a3 3 0 0 0-5.356-1.857" />
            <path d="M9 20H4v-2a3 3 0 0 1 5.356-1.857" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <p>{t.dash.noData}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="dash-empty__cta"
            onClick={openCreate}
          >
            {t.dash.add ?? "Add Partner"}
          </Button>
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <PartnersHead t={t} />
            <tbody>
              {partners.map((p) => (
                <tr key={p.id}>
                  <td>
                    <DashThumb src={p.logoUrl} alt={p.name} />
                  </td>
                  <td>{p.name}</td>
                  <td>
                    {p.websiteUrl ? (
                      <a
                        href={
                          p.websiteUrl.startsWith("http") ? p.websiteUrl : `https://${p.websiteUrl}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "var(--blue)" }}
                      >
                        {hostnameOf(p.websiteUrl)}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{p.order}</td>
                  <td>
                    <span
                      className={`status-badge ${p.isActive ? "status-badge--ok" : "status-badge--off"}`}
                    >
                      {p.isActive ? "Active" : "Off"}
                    </span>
                  </td>
                  <td>
                    <div className="dash-actions">
                      <Button type="button" variant="outline" size="sm" onClick={() => openForm(p)}>
                        {t.dash.edit ?? "Edit"}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deleting}
                        onClick={() => del.prompt(p.id)}
                      >
                        {t.dash.delete ?? "Delete"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={del.open}
        onOpenChange={del.setOpen}
        title="Delete this partner?"
        description="This action cannot be undone."
        confirmText="Delete"
        onConfirm={del.confirm}
        loading={deleting}
      />

      {/* Create / Edit dialog */}
      <PartnerFormDialog
        key={formKey}
        open={open}
        editing={editing}
        t={t}
        onOpenChange={(v) => !v && closeAndReset()}
        onCancel={() => setOpen(false)}
        onSaved={closeAndReset}
      />
    </div>
  );
}
