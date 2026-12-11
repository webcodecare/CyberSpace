"use client";

import { formatDate } from "@/lib/format";
import type { Dict, Locale } from "@/lib/i18n";
import { inquiryTargetName, type Inquiry } from "@/redux/fetchers/inquiry/inquiryApi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
} from "@/components/ui/dialog";
import { MessageSquare, User, Phone, Package, Calendar } from "lucide-react";
import {
  InquiryStatusSelect,
  statusClass,
  statusLabel,
} from "@/components/dashboard/inquiryStatus";

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="inq-detail-row">
      <span className="inq-detail-icon">{icon}</span>
      <div>
        <p className="inq-detail-label">{label}</p>
        {children}
      </div>
    </div>
  );
}

/** Read-only inquiry details with a status picker. Open while `selected` is set. */
export default function InquiryDetailDialog({
  selected,
  lang,
  t,
  statusDisabled,
  onStatusChange,
  onClose,
}: {
  selected: Inquiry | null;
  lang: string;
  t: Dict;
  statusDisabled: boolean;
  onStatusChange: (id: number, status: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!selected}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="default">
        <DialogHeader>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                flexShrink: 0,
                background: "linear-gradient(135deg, #1457d9 0%, #2f6bff 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 12px rgba(20,87,217,0.3)",
              }}
            >
              <MessageSquare size={16} color="#fff" />
            </div>
            <div>
              <DialogTitle>Inquiry #{selected?.id}</DialogTitle>
              <p style={{ margin: 0, fontSize: ".8rem", color: "var(--muted)" }}>
                {selected && formatDate(selected.createdAt, lang as Locale)}
              </p>
            </div>
          </div>
        </DialogHeader>

        <DialogBody>
          {selected && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Status badge + update */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span
                  className={`status-badge ${statusClass(selected.status)}`}
                  style={{ fontSize: ".82rem", padding: "4px 12px" }}
                >
                  {statusLabel(selected.status, t)}
                </span>
                <InquiryStatusSelect
                  status={selected.status}
                  disabled={statusDisabled}
                  onChange={(s) => onStatusChange(selected.id, s)}
                  style={{ fontSize: ".82rem" }}
                  t={t}
                />
              </div>

              <div style={{ height: 1, background: "var(--border)" }} />

              {/* Info rows */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <DetailRow icon={<User size={14} />} label="Customer">
                  <p className="inq-detail-value">{selected.name}</p>
                </DetailRow>
                <DetailRow icon={<Phone size={14} />} label="Phone">
                  <a
                    href={`tel:${selected.phone}`}
                    className="inq-detail-value inq-detail-value--link"
                  >
                    {selected.phone}
                  </a>
                </DetailRow>
                <DetailRow icon={<Package size={14} />} label="Product">
                  <p className="inq-detail-value">{inquiryTargetName(selected, lang)}</p>
                </DetailRow>
                {selected.submittedBy && (
                  <DetailRow icon={<Calendar size={14} />} label="Submitted by">
                    <p className="inq-detail-value">
                      {selected.submittedBy.name ?? selected.submittedBy.email}
                    </p>
                  </DetailRow>
                )}
              </div>

              {/* Message */}
              {selected.message && (
                <>
                  <div style={{ height: 1, background: "var(--border)" }} />
                  <div>
                    <p className="inq-detail-label" style={{ marginBottom: 8 }}>
                      Message
                    </p>
                    <div className="inq-message-box">{selected.message}</div>
                  </div>
                </>
              )}

              {!selected.message && (
                <p style={{ color: "var(--muted)", fontSize: ".85rem", fontStyle: "italic" }}>
                  No message provided.
                </p>
              )}
            </div>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
