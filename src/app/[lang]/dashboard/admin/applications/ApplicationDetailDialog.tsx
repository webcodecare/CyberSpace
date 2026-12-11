"use client";

import { Download, FileText, Mail, Phone, Briefcase } from "lucide-react";
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type JobApplication,
} from "@/redux/fetchers/job/jobApi";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";

export const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const size = (b: number) =>
  b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`;

/** Applicant details, status picker, CV download and HR e-mail retry. Open while `selected` is set. */
export default function ApplicationDetailDialog({
  selected,
  saving,
  resending,
  onStatusChange,
  onRetryEmail,
  onClose,
}: {
  selected: JobApplication | null;
  saving: boolean;
  resending: boolean;
  onStatusChange: (a: JobApplication, s: ApplicationStatus) => void;
  onRetryEmail: (a: JobApplication) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!selected} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="wide">
        {selected && (
          <>
            <DialogHeader>
              <DialogTitle>{selected.fullName}</DialogTitle>
              <DialogDescription>
                Applied for {selected.job.title} on {new Date(selected.appliedAt).toLocaleString()}
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <dl className="job-detail-grid">
                <div>
                  <dt>
                    <Mail size={13} /> Email
                  </dt>
                  <dd>
                    <a href={`mailto:${selected.email}`}>{selected.email}</a>
                  </dd>
                </div>
                <div>
                  <dt>
                    <Phone size={13} /> Phone
                  </dt>
                  <dd>{selected.phone}</dd>
                </div>
                <div>
                  <dt>
                    <Briefcase size={13} /> Job
                  </dt>
                  <dd>
                    {selected.job.title} · {selected.job.department}
                  </dd>
                </div>
                <div>
                  <dt>
                    <FileText size={13} /> CV
                  </dt>
                  <dd>
                    {selected.cvOriginalName} ({size(selected.cvSize)})
                  </dd>
                </div>
              </dl>
              <div className="pf-field" style={{ marginTop: 14 }}>
                <label className="pf-label" htmlFor="app-status">
                  Status
                </label>
                <Select
                  value={selected.status}
                  disabled={saving}
                  onValueChange={(v) => onStatusChange(selected, v as ApplicationStatus)}
                >
                  <SelectTrigger id="app-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLICATION_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {cap(st)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <h4 style={{ margin: "16px 0 6px", fontSize: ".85rem" }}>Message</h4>
              <p style={{ whiteSpace: "pre-wrap", color: "var(--muted)", fontSize: ".9rem" }}>
                {selected.message || "No message provided."}
              </p>
            </DialogBody>
            <DialogFooter>
              {selected.emailStatus !== "SENT" && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={resending}
                  onClick={() => onRetryEmail(selected)}
                >
                  {resending ? "Sending…" : "Retry email"}
                </Button>
              )}
              <Button type="button" asChild>
                <a href={`/api/job-applications/${selected.id}/cv`}>
                  <Download size={14} /> Download CV
                </a>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
