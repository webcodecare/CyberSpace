"use client";

import { useState } from "react";
import {
  useCreateJobMutation,
  useUpdateJobMutation,
  EMPLOYMENT_LABEL,
  WORKPLACE_LABEL,
  type Job,
  type JobInput,
  type JobTranslation,
  JOB_LANGS,
  type JobLang,
  type JobStatus,
  type EmploymentType,
  type WorkplaceType,
} from "@/redux/fetchers/job/jobApi";
import RichTextEditor from "@/components/dashboard/RichTextEditor";
import { Field } from "@/components/dashboard/form/Field";
import { LangTabs } from "@/components/dashboard/form/LangTabs";
import { LANG_NAME } from "@/components/dashboard/form/langs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogForm,
} from "@/components/ui/dialog";
import { errMsg } from "@/lib/apiError";
import { emptyForm, endOfDay, jobToForm, plain, type JobForm, type TrForm } from "./jobForm";

/**
 * Create / edit job dialog. The parent remounts it (via `key`) on every open, so the
 * form starts from `editing` (or empty). It cannot be closed while a save is running.
 */
export default function JobFormDialog({
  open,
  editing,
  onOpenChange,
}: {
  open: boolean;
  editing: Job | null;
  onOpenChange: (v: boolean) => void;
}) {
  const [createJob, { isLoading: creating }] = useCreateJobMutation();
  const [updateJob, { isLoading: updating }] = useUpdateJobMutation();

  const [form, setForm] = useState<JobForm>(() => (editing ? jobToForm(editing) : emptyForm()));
  const [activeLang, setActiveLang] = useState<JobLang>("EN");
  const [error, setError] = useState("");

  const busy = creating || updating;
  const set = <K extends Exclude<keyof JobForm, "tr">>(k: K, v: JobForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const setTr = <K extends keyof TrForm>(l: JobLang, k: K, v: TrForm[K]) =>
    setForm((f) => ({ ...f, tr: { ...f.tr, [l]: { ...f.tr[l], [k]: v } } }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.department.trim()) return setError("Department is required.");
    if (!form.location.trim()) return setError("Location is required.");
    if (!form.expiresAt) return setError("Application expiry date is required.");
    const vacancies = parseInt(form.vacancies, 10);
    if (!Number.isInteger(vacancies) || vacancies < 1) return setError("Vacancies must be at least 1.");
    const expiresAt = endOfDay(form.expiresAt);
    const postedAt = form.postedAt ? new Date(`${form.postedAt}T00:00:00`) : new Date();
    if (expiresAt <= postedAt) return setError("Expiry date must be after the posted date.");
    if (form.status === "PUBLISHED" && expiresAt.getTime() <= Date.now())
      return setError("Expiry date must be in the future to publish.");

    // English is the fallback language and is mandatory; AZ/RU are validated only when started.
    const translations: JobTranslation[] = [];
    for (const l of JOB_LANGS) {
      const f = form.tr[l];
      const started = Object.values(f).some((v) => plain(v));
      if (l !== "EN" && !started) continue;
      const fail = (msg: string) => {
        setActiveLang(l);
        setError(`${LANG_NAME[l]}: ${msg}`);
      };
      if (f.title.trim().length < 2) return fail("job title is required.");
      if (plain(f.description).length < 5) return fail("job description is required.");
      if (plain(f.requirements).length < 5) return fail("requirements and qualifications are required.");
      translations.push({
        lang: l,
        title: f.title.trim(),
        shortDescription: f.shortDescription.trim() || null,
        description: f.description,
        responsibilities: plain(f.responsibilities) ? f.responsibilities : null,
        requirements: f.requirements,
        requiredSkills: f.requiredSkills.split(",").map((x) => x.trim()).filter(Boolean),
        experienceLevel: f.experienceLevel.trim() || null,
        educationRequirements: plain(f.educationRequirements) ? f.educationRequirements : null,
      });
    }

    const body: JobInput = {
      department: form.department.trim(),
      employmentType: form.employmentType,
      workplaceType: form.workplaceType,
      location: form.location.trim(),
      vacancies,
      salaryRange: form.salaryRange.trim() || null,
      postedAt: postedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      status: form.status,
      translations,
    };
    try {
      if (editing) await updateJob({ id: editing.id, body }).unwrap();
      else await createJob(body).unwrap();
      onOpenChange(false);
    } catch (err) {
      setError(errMsg(err, "Save failed. Please try again."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent size="xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Job" : "New Job"}</DialogTitle>
          <DialogDescription>Fields marked * are required.</DialogDescription>
        </DialogHeader>
        <DialogForm id="job-form" onSubmit={submit} noValidate>
          <DialogBody>
            {error && <p className="pf-alert pf-alert--error" role="alert">{error}</p>}

            <div className="pf-grid-2">
              <Field label="Department *" id="j-dept">
                <Input id="j-dept" className="pf-input" value={form.department} maxLength={120} disabled={busy} onChange={(e) => set("department", e.target.value)} />
              </Field>
              <Field label="Employment Type" id="j-emp">
                <Select value={form.employmentType} onValueChange={(v) => set("employmentType", v as EmploymentType)} disabled={busy}>
                  <SelectTrigger id="j-emp"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(EMPLOYMENT_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Workplace Type" id="j-wp">
                <Select value={form.workplaceType} onValueChange={(v) => set("workplaceType", v as WorkplaceType)} disabled={busy}>
                  <SelectTrigger id="j-wp"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(WORKPLACE_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Location *" id="j-loc">
                <Input id="j-loc" className="pf-input" value={form.location} maxLength={200} disabled={busy} onChange={(e) => set("location", e.target.value)} />
              </Field>
              <Field label="Number of Vacancies" id="j-vac">
                <Input id="j-vac" type="number" min={1} className="pf-input" value={form.vacancies} disabled={busy} onChange={(e) => set("vacancies", e.target.value)} />
              </Field>
              <Field label="Salary Range (optional)" id="j-sal">
                <Input id="j-sal" className="pf-input" placeholder="e.g. 1500–2500 AZN" value={form.salaryRange} maxLength={120} disabled={busy} onChange={(e) => set("salaryRange", e.target.value)} />
              </Field>
              <Field label="Posted Date" id="j-posted">
                <DatePicker id="j-posted" value={form.postedAt} disabled={busy} onChange={(v) => set("postedAt", v)} />
              </Field>
              <Field label="Application Expiry Date *" id="j-exp-date">
                <DatePicker id="j-exp-date" value={form.expiresAt} min={form.postedAt || undefined} placeholder="Select deadline" disabled={busy} onChange={(v) => set("expiresAt", v)} />
              </Field>
              <Field label="Job Status" id="j-status">
                <Select value={form.status === "EXPIRED" ? "DRAFT" : form.status} onValueChange={(v) => set("status", v as JobStatus)} disabled={busy}>
                  <SelectTrigger id="j-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                  </SelectContent>
                </Select>
                <span className="pf-hint">Jobs become Expired automatically after the expiry date.</span>
              </Field>
            </div>

            <LangTabs
              active={activeLang}
              onChange={setActiveLang}
              filled={(l) => !!form.tr[l].title.trim()}
              style={{ marginTop: 18 }}
            />

            {JOB_LANGS.map((l) => {
              const f = form.tr[l];
              return (
                <div key={l} role="tabpanel" hidden={activeLang !== l} style={{ marginTop: 14 }}>
                  <div className="pf-grid-2">
                    <Field label={`Job Title (${l}) ${l === "EN" ? "*" : ""}`} id={`j-title-${l}`}>
                      <Input id={`j-title-${l}`} className="pf-input" value={f.title} maxLength={200} disabled={busy} onChange={(e) => setTr(l, "title", e.target.value)} />
                    </Field>
                    <Field label={`Experience Level (${l})`} id={`j-exp-${l}`}>
                      <Input id={`j-exp-${l}`} className="pf-input" placeholder="e.g. 2–4 years" value={f.experienceLevel} maxLength={120} disabled={busy} onChange={(e) => setTr(l, "experienceLevel", e.target.value)} />
                    </Field>
                  </div>
                  <Field label={`Short Description (${l})`} id={`j-short-${l}`} mt>
                    <textarea id={`j-short-${l}`} rows={2} maxLength={300} className="pf-textarea" value={f.shortDescription} disabled={busy} onChange={(e) => setTr(l, "shortDescription", e.target.value)} placeholder="Shown on the job card. Leave empty to use the start of the full description." />
                  </Field>
                  <Field label={`Full Job Description (${l}) ${l === "EN" ? "*" : ""}`} id={`j-desc-${l}`} mt>
                    <RichTextEditor id={`j-desc-${l}`} value={f.description} onChange={(v) => setTr(l, "description", v)} disabled={busy} />
                  </Field>
                  <Field label={`Responsibilities (${l})`} id={`j-resp-${l}`} mt>
                    <RichTextEditor id={`j-resp-${l}`} value={f.responsibilities} onChange={(v) => setTr(l, "responsibilities", v)} disabled={busy} />
                  </Field>
                  <Field label={`Requirements and Qualifications (${l}) ${l === "EN" ? "*" : ""}`} id={`j-req-${l}`} mt>
                    <RichTextEditor id={`j-req-${l}`} value={f.requirements} onChange={(v) => setTr(l, "requirements", v)} disabled={busy} />
                  </Field>
                  <Field label={`Required Skills (${l})`} id={`j-skills-${l}`} mt>
                    <Input id={`j-skills-${l}`} className="pf-input" placeholder="React, TypeScript, Git" value={f.requiredSkills} disabled={busy} onChange={(e) => setTr(l, "requiredSkills", e.target.value)} />
                    <span className="pf-hint">Comma-separated.</span>
                  </Field>
                  <Field label={`Education Requirements (${l})`} id={`j-edu-${l}`} mt>
                    <RichTextEditor id={`j-edu-${l}`} value={f.educationRequirements} onChange={(v) => setTr(l, "educationRequirements", v)} disabled={busy} minHeight={90} />
                  </Field>
                </div>
              );
            })}
            <p className="pf-hint" style={{ marginTop: 12 }}>
              English is required and is shown when a visitor's language has no translation. Saving
              only updates the languages that have a title; other languages are never overwritten.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" form="job-form" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save Changes" : "Create Job"}
            </Button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
