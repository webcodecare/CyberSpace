"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileText } from "lucide-react";
import {
  useGetApplicationsQuery,
  useGetJobsQuery,
  useUpdateApplicationStatusMutation,
  useResendApplicationEmailMutation,
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type JobApplication,
} from "@/redux/fetchers/job/jobApi";
import Pagination from "@/components/dashboard/Pagination";
import SkeletonTableRows from "@/components/dashboard/SkeletonTableRows";
import PageHeader from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import ApplicationDetailDialog, { cap } from "./ApplicationDetailDialog";

export default function ApplicationsClient({ lang: _lang }: { lang: string }) {
  const params = useSearchParams();
  const initialJob = Number(params.get("jobId")) || "";

  const [jobId, setJobId] = useState<number | "">(initialJob);
  const [status, setStatus] = useState<ApplicationStatus | "">("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading, isError } = useGetApplicationsQuery({ jobId, status, search, from, to, page, limit });
  const { data: jobsData } = useGetJobsQuery({ limit: 100 });
  const [updateStatus, { isLoading: saving }] = useUpdateApplicationStatusMutation();
  const [resend, { isLoading: resending }] = useResendApplicationEmailMutation();

  const [selected, setSelected] = useState<JobApplication | null>(null);
  const [msg, setMsg] = useState("");

  const apps = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const reset = () => setPage(1);

  async function changeStatus(a: JobApplication, s: ApplicationStatus) {
    setMsg("");
    try {
      const updated = await updateStatus({ id: a.id, status: s }).unwrap();
      setSelected((cur) => (cur && cur.id === a.id ? { ...cur, status: updated.status } : cur));
    } catch {
      setMsg("Could not update status.");
    }
  }

  async function retryEmail(a: JobApplication) {
    setMsg("");
    try {
      const updated = await resend(a.id).unwrap();
      setSelected((cur) => (cur && cur.id === a.id ? updated : cur));
      setMsg(updated.emailStatus === "SENT" ? "Email sent to HR." : `Email still failing: ${updated.emailError ?? "unknown error"}`);
    } catch {
      setMsg("Email retry failed.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Applications"
        subtitle={isLoading ? "Loading…" : `${total} application${total === 1 ? "" : "s"} found`}
      />

      <div className="dash-toolbar">
        <input
          className="dash-search"
          placeholder="Search name, email or phone…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            reset();
          }}
        />
        <Select
          value={jobId === "" ? "__all__" : String(jobId)}
          onValueChange={(v) => {
            setJobId(v === "__all__" ? "" : Number(v));
            reset();
          }}
        >
          <SelectTrigger aria-label="Filter by job"><SelectValue placeholder="All jobs" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All jobs</SelectItem>
            {(jobsData?.data ?? []).map((j) => (
              <SelectItem key={j.id} value={String(j.id)}>
                {j.title} ({j._count.applications})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status === "" ? "__all__" : status}
          onValueChange={(v) => {
            setStatus(v === "__all__" ? "" : (v as ApplicationStatus));
            reset();
          }}
        >
          <SelectTrigger aria-label="Filter by status"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All statuses</SelectItem>
            {APPLICATION_STATUSES.map((st) => (
              <SelectItem key={st} value={st}>{cap(st)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DatePicker value={from} max={to || undefined} placeholder="From date" clearable aria-label="From date" onChange={(v) => { setFrom(v); reset(); }} />
        <DatePicker value={to} min={from || undefined} placeholder="To date" clearable aria-label="To date" onChange={(v) => { setTo(v); reset(); }} />
      </div>

      {msg && <p className="notice notice--ok mb-3">{msg}</p>}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Job</th>
              <th>Applied</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonTableRows columns={["text", "text", "text", "badge", "badge"]} />
            ) : isError ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "var(--red)" }}>
                  Failed to load applications.
                </td>
              </tr>
            ) : apps.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="dash-empty">
                    <FileText size={34} style={{ opacity: 0.3 }} />
                    <p>No applications match your filters.</p>
                  </div>
                </td>
              </tr>
            ) : (
              apps.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.fullName}</strong>
                    <div style={{ fontSize: ".78rem", color: "var(--muted)" }}>
                      {a.email} · {a.phone}
                    </div>
                  </td>
                  <td>{a.job.title}</td>
                  <td>{new Date(a.appliedAt).toLocaleString()}</td>
                  <td>
                    <Select value={a.status} disabled={saving} onValueChange={(v) => changeStatus(a, v as ApplicationStatus)}>
                      <SelectTrigger aria-label={`Status for ${a.fullName}`}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {APPLICATION_STATUSES.map((st) => (
                          <SelectItem key={st} value={st}>{cap(st)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td>
                    <div className="dash-actions">
                      <Button type="button" variant="outline" size="sm" onClick={() => setSelected(a)}>
                        View
                      </Button>
                      <Button type="button" variant="outline" size="sm" asChild>
                        <a href={`/api/job-applications/${a.id}/cv`} aria-label={`Download CV of ${a.fullName}`}>
                          <Download size={14} /> CV
                        </a>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} limit={limit} total={total} onPage={setPage} />

      <ApplicationDetailDialog
        selected={selected}
        saving={saving}
        resending={resending}
        onStatusChange={changeStatus}
        onRetryEmail={retryEmail}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
