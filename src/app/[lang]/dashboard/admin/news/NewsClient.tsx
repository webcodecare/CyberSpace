"use client";

import { useState } from "react";
import {
  useGetNewsQuery,
  useDeleteNewsMutation,
  type NewsItem,
} from "@/redux/fetchers/news/newsApi";
import SkeletonTableRows from "@/components/dashboard/SkeletonTableRows";
import PageHeader from "@/components/dashboard/PageHeader";
import DashThumb from "@/components/dashboard/DashThumb";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatDate } from "@/lib/format";
import { useDeleteConfirm } from "@/lib/useDeleteConfirm";
import type { Dict, Locale } from "@/lib/i18n";
import NewsFormDialog from "./NewsFormDialog";

function NewsHead({ t }: { t: Dict }) {
  return (
    <thead>
      <tr>
        <th>Cover</th>
        <th>Title</th>
        <th>Slug</th>
        <th>{t.dash.status}</th>
        <th>{t.dash.date}</th>
        <th>{t.dash.actions}</th>
      </tr>
    </thead>
  );
}

export default function NewsClient({ lang, t }: { lang: string; t: Dict }) {
  const { data: news = [], isLoading } = useGetNewsQuery();
  const [deleteNews, { isLoading: deleting }] = useDeleteNewsMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<NewsItem | null>(null);
  // Bumped on every open so the dialog remounts with a fresh form.
  const [formKey, setFormKey] = useState(0);

  const del = useDeleteConfirm((id: number) => deleteNews(id).unwrap());

  function openForm(item: NewsItem | null) {
    setEditing(item);
    setFormKey((k) => k + 1);
    setOpen(true);
  }
  const openCreate = () => openForm(null);

  function closeAndReset() {
    setOpen(false);
    setEditing(null);
  }

  const L = lang as Locale;

  function getTitle(item: NewsItem) {
    const trans = item.translations.find((x) => x.lang === L.toUpperCase()) ?? item.translations[0];
    return trans?.title ?? item.slug;
  }

  return (
    <div>
      <PageHeader
        title={t.dash.news ?? "News"}
        subtitle="Publish and manage news articles in all languages."
        action={
          <Button type="button" size="sm" onClick={openCreate} style={{ flexShrink: 0 }}>
            + {t.dash.add ?? "New Article"}
          </Button>
        }
      />

      {isLoading ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <NewsHead t={t} />
            <tbody>
              <SkeletonTableRows columns={["thumb", "text", "text", "badge", "sm", "badge"]} />
            </tbody>
          </table>
        </div>
      ) : news.length === 0 ? (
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
            <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
            <path d="M18 14h-8M15 18h-5M10 6h8v4h-8z" />
          </svg>
          <p>{t.dash.noData}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="dash-empty__cta"
            onClick={openCreate}
          >
            {t.dash.add ?? "New Article"}
          </Button>
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <NewsHead t={t} />
            <tbody>
              {news.map((item) => {
                const title = getTitle(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <DashThumb src={item.imageUrl} alt="" />
                    </td>
                    <td className="dash-ellipsis-cell" title={title}>
                      {title}
                    </td>
                    <td>
                      <code className="dash-code" title={item.slug}>
                        {item.slug}
                      </code>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${item.status === "PUBLISHED" ? "status-badge--published" : "status-badge--draft"}`}
                      >
                        {item.status === "PUBLISHED"
                          ? (t.dash.published ?? "Published")
                          : (t.dash.draft ?? "Draft")}
                      </span>
                    </td>
                    <td>{item.publishedAt ? formatDate(item.publishedAt, L) : "—"}</td>
                    <td>
                      <div className="dash-actions">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openForm(item)}
                        >
                          {t.dash.edit ?? "Edit"}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deleting}
                          onClick={() => del.prompt(item.id)}
                        >
                          {t.dash.delete ?? "Delete"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={del.open}
        onOpenChange={del.setOpen}
        title="Delete this article?"
        description="This action cannot be undone."
        confirmText="Delete"
        onConfirm={del.confirm}
        loading={deleting}
      />

      {/* Create / Edit dialog */}
      <NewsFormDialog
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
