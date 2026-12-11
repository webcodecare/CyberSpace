"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase } from "lucide-react";
import {
  useGetJobsQuery,
  useGetJobStatsQuery,
  useSetJobStatusMutation,
  useDeleteJobMutation,
  EMPLOYMENT_LABEL,
  WORKPLACE_LABEL,
  type Job,
  type JobStatus,
} from "@/redux/fetchers/job/jobApi";
import Pagination from "@/components/dashboard/Pagination";
import SkeletonTableRows from "@/components/dashboard/SkeletonTableRows";
import PageHeader from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { errMsg } from "@/lib/apiError";
import JobFormDialog from "./JobFormDialog";
import JobStatsGrid from "./JobStatsGrid";
import { STATUS_CLASS, shownStatus } from "./jobForm";

export default function JobsClient({ lang }: { lang: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading, isError } = useGetJobsQuery({ search, status, page, limit });
  const { data: stats, isLoading: statsLoading } = useGetJobStatsQuery();
  const [setJobStatus, { isLoading: toggling }] = useSetJobStatusMutation();
  const [deleteJob, { isLoading: deleting }] = useDeleteJobMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  // Bumped on every open so the dialog remounts with a fresh form.
  const [formKey, setFormKey] = useState(0);
  const [rowError, setRowError] = useState("");
  const [toDelete, setToDelete] = useState<Job | null>(null);

  const jobs = data?.data ?? [];

  function openForm(j: Job | null) {
    setEditing(j);
    setFormKey((k) => k + 1);
    setOpen(true);
  }
  const openCreate = () => openForm(null);

  async function toggle(j: Job) {
    setRowError("");
    try {
      await setJobStatus({ id: j.id, status: j.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" }).unwrap();
    } catch (err) {
      setRowError(errMsg(err, "Could not change status."));
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteJob(toDelete.id).unwrap();
      if (jobs.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      setRowError(errMsg(err, "Delete failed."));
    }
    setToDelete(null);
  }

  return (
    <div>
      <PageHeader
        title="Job Management"
        subtitle="Create vacancies, set deadlines and track applications."
        action={
          <Button type="button" size="sm" onClick={openCreate} style={{ flexShrink: 0 }}>
            + New Job
          </Button>
        }
      />

      <JobStatsGrid stats={stats} loading={statsLoading} />

      <div className="dash-toolbar">
        <input
          className="dash-search"
          placeholder="Search title, department, location…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <div className="dash-filters">
          {(["", "DRAFT", "PUBLISHED", "EXPIRED"] as const).map((s) => (
            <button
              key={s || "all"}
              type="button"
              className={`dash-filter-btn${status === s ? " is-active" : ""}`}
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
            >
              {s ? s.charAt(0) + s.slice(1).toLowerCase() : "All"}
            </button>
          ))}
        </div>
      </div>

      {rowError && <p className="pf-alert pf-alert--error" role="alert">{rowError}</p>}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Type</th>
              <th>Deadline</th>
              <th>Status</th>
              <th>Applications</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonTableRows columns={["text", "text", "text", "badge", "sm", "badge"]} />
            ) : isError ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "var(--red)" }}>
                  Failed to load jobs.
                </td>
              </tr>
            ) : jobs.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="dash-empty">
                    <Briefcase size={34} style={{ opacity: 0.3 }} />
                    <p>No jobs found.</p>
                    <Button type="button" size="sm" variant="outline" onClick={openCreate}>
                      Create your first job
                    </Button>
                  </div>
                </td>
              </tr>
            ) : (
              jobs.map((j) => {
                const st = shownStatus(j);
                return (
                  <tr key={j.id}>
                    <td>
                      <strong>{j.title}</strong>
                      <div style={{ fontSize: ".78rem", color: "var(--muted)" }}>
                        {j.department} · {j.location}
                      </div>
                    </td>
                    <td>
                      {EMPLOYMENT_LABEL[j.employmentType]}
                      <div style={{ fontSize: ".78rem", color: "var(--muted)" }}>
                        {WORKPLACE_LABEL[j.workplaceType]}
                      </div>
                    </td>
                    <td>{new Date(j.expiresAt).toLocaleDateString()}</td>
                    <td>
                      <span className={`status-badge ${STATUS_CLASS[st]}`}>{st}</span>
                    </td>
                    <td>
                      <Link
                        href={`/${lang}/dashboard/admin/applications?jobId=${j.id}`}
                        className="count-badge"
                        title="View applications"
                      >
                        {j._count.applications} {j._count.applications === 1 ? "Application" : "Applications"}
                      </Link>
                    </td>
                    <td>
                      <div className="dash-actions">
                        <Button type="button" variant="outline" size="sm" onClick={() => openForm(j)}>
                          Edit
                        </Button>
                        {st !== "EXPIRED" && (
                          <Button type="button" variant="outline" size="sm" disabled={toggling} onClick={() => toggle(j)}>
                            {j.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                          </Button>
                        )}
                        <Button type="button" variant="destructive" size="sm" onClick={() => setToDelete(j)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} limit={limit} total={data?.meta.total ?? 0} onPage={setPage} />

      {stats && stats.applicationsPerJob.length > 0 && (
        <div className="dash-table-wrap" style={{ marginTop: 20, padding: "14px 18px" }}>
          <h3 style={{ fontSize: ".95rem", marginBottom: 8 }}>Applications per vacancy</h3>
          <ul className="job-count-list">
            {stats.applicationsPerJob.map((j) => (
              <li key={j.id}>
                <span>{j.title}</span>
                <strong>
                  {j.applications} {j.applications === 1 ? "Application" : "Applications"}
                </strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title={`Delete "${toDelete?.title ?? ""}"?`}
        description={`This permanently deletes the job and its ${toDelete?._count.applications ?? 0} application(s), including uploaded CVs. This cannot be undone.`}
        confirmText="Delete"
        onConfirm={confirmDelete}
        loading={deleting}
      />

      <JobFormDialog key={formKey} open={open} editing={editing} onOpenChange={setOpen} />
    </div>
  );
}
