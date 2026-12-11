"use client";

import { useMemo, useState } from "react";
import { formatDate } from "@/lib/format";
import type { Dict, Locale } from "@/lib/i18n";
import {
  useGetInquiriesQuery,
  useUpdateInquiryMutation,
  type Inquiry,
  inquiryTargetName,
} from "@/redux/fetchers/inquiry/inquiryApi";
import PageHeader from "@/components/dashboard/PageHeader";
import { MessageSquare } from "lucide-react";
import InquiryDetailDialog from "./InquiryDetailDialog";
import { InquiryStatusSelect, statusLabel } from "@/components/dashboard/inquiryStatus";

const STATUSES = ["ALL", "NEW", "IN_PROGRESS", "DONE"];

function InquiriesHead({ t }: { t: Dict }) {
  return (
    <thead>
      <tr>
        <th>#</th>
        <th>{t.dash.product}</th>
        <th>{t.dash.customer}</th>
        <th>{t.dash.phone}</th>
        <th>{t.dash.date}</th>
        <th>{t.dash.status}</th>
        <th></th>
      </tr>
    </thead>
  );
}

export default function InquiriesClient({ lang, t }: { lang: string; t: Dict }) {
  const { data: inquiries = [], isLoading } = useGetInquiriesQuery();
  const [updateInquiry, { isLoading: updating }] = useUpdateInquiryMutation();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Inquiry | null>(null);

  const filtered = useMemo(
    () =>
      inquiries.filter((i) => {
        if (filter !== "ALL" && i.status !== filter) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            i.name.toLowerCase().includes(q) ||
            i.phone.includes(q) ||
            inquiryTargetName(i, lang).toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [inquiries, filter, search, lang],
  );

  async function updateStatus(id: number, status: string) {
    setUpdatingId(id);
    try {
      await updateInquiry({ id, status }).unwrap();
      if (selected?.id === id) setSelected((prev) => (prev ? { ...prev, status } : prev));
    } catch {
      // silent
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title={t.dash.inquiries}
        subtitle="Review and update the status of customer inquiries."
      />
      <div className="dash-toolbar">
        <input
          type="text"
          className="dash-search"
          placeholder={t.dash.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="dash-filters">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className={`dash-filter-btn${filter === s ? " is-active" : ""}`}
              onClick={() => setFilter(s)}
            >
              {s === "ALL" ? t.dash.filterAll : statusLabel(s, t)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <InquiriesHead t={t} />
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td>
                    <span className="skel skel--sm" style={{ width: 24 }} />
                  </td>
                  <td>
                    <span className="skel skel--md" />
                  </td>
                  <td>
                    <span className="skel skel--md" />
                  </td>
                  <td>
                    <span className="skel skel--sm" />
                  </td>
                  <td>
                    <span className="skel skel--sm" />
                  </td>
                  <td>
                    <span className="skel skel--badge" />
                  </td>
                  <td>
                    <span className="skel skel--badge" style={{ width: 32 }} />
                  </td>
                </tr>
              ))}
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
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <p>{t.dash.noData}</p>
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <InquiriesHead t={t} />
            <tbody>
              {filtered.map((inq) => (
                <tr key={inq.id} style={{ cursor: "pointer" }} onClick={() => setSelected(inq)}>
                  <td className="dash-table__id">{inq.id}</td>
                  <td>
                    <span className="dash-name">{inquiryTargetName(inq, lang)}</span>
                  </td>
                  <td>{inq.name}</td>
                  <td>{inq.phone}</td>
                  <td>{formatDate(inq.createdAt, lang as Locale)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <InquiryStatusSelect
                      status={inq.status}
                      disabled={updatingId === inq.id || updating}
                      onChange={(s) => updateStatus(inq.id, s)}
                      t={t}
                    />
                  </td>
                  <td>
                    <div className="dash-actions">
                      <button
                        type="button"
                        className="inq-view-btn"
                        title="View details"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(inq);
                        }}
                      >
                        <MessageSquare size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Inquiry Detail Modal */}
      <InquiryDetailDialog
        selected={selected}
        lang={lang}
        t={t}
        statusDisabled={selected ? updatingId === selected.id || updating : false}
        onStatusChange={updateStatus}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
