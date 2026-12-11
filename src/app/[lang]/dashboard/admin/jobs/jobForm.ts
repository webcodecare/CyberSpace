import type {
  Job,
  JobLang,
  JobStatus,
  EmploymentType,
  WorkplaceType,
} from "@/redux/fetchers/job/jobApi";

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Date-only value (YYYY-MM-DD) in the admin's local time, for <input type="date">. */
const toLocalDate = (iso: string) => toLocalInput(iso).slice(0, 10);

/** The deadline is a date: applications stay open through the end of that day (local time). */
export const endOfDay = (date: string) => new Date(`${date}T23:59:59`);

export interface TrForm {
  title: string;
  shortDescription: string;
  description: string;
  responsibilities: string;
  requirements: string;
  requiredSkills: string;
  experienceLevel: string;
  educationRequirements: string;
}

export interface JobForm {
  department: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  location: string;
  vacancies: string;
  salaryRange: string;
  postedAt: string;
  expiresAt: string;
  status: JobStatus;
  tr: Record<JobLang, TrForm>;
}

const emptyTr = (): TrForm => ({
  title: "",
  shortDescription: "",
  description: "",
  responsibilities: "",
  requirements: "",
  requiredSkills: "",
  experienceLevel: "",
  educationRequirements: "",
});

export const emptyForm = (): JobForm => ({
  department: "",
  employmentType: "FULL_TIME",
  workplaceType: "ON_SITE",
  location: "",
  vacancies: "1",
  salaryRange: "",
  postedAt: toLocalDate(new Date().toISOString()),
  expiresAt: "",
  status: "DRAFT",
  tr: { EN: emptyTr(), AZ: emptyTr(), RU: emptyTr() },
});

export function jobToForm(j: Job): JobForm {
  const tr = { EN: emptyTr(), AZ: emptyTr(), RU: emptyTr() };
  for (const t of j.translations) {
    tr[t.lang] = {
      title: t.title,
      shortDescription: t.shortDescription ?? "",
      description: t.description,
      responsibilities: t.responsibilities ?? "",
      requirements: t.requirements,
      requiredSkills: t.requiredSkills.join(", "),
      experienceLevel: t.experienceLevel ?? "",
      educationRequirements: t.educationRequirements ?? "",
    };
  }
  return {
    department: j.department,
    employmentType: j.employmentType,
    workplaceType: j.workplaceType,
    location: j.location,
    vacancies: String(j.vacancies),
    salaryRange: j.salaryRange ?? "",
    postedAt: toLocalDate(j.postedAt),
    expiresAt: toLocalDate(j.expiresAt),
    status: j.status,
    tr,
  };
}

/** Text content of rich-text HTML, used to decide whether a field is really filled in. */
export const plain = (html: string) => html.replace(/<[^>]*>/g, "").trim();

export const STATUS_CLASS: Record<JobStatus, string> = {
  DRAFT: "status-badge--draft",
  PUBLISHED: "status-badge--published",
  EXPIRED: "status-badge--expired",
};

/** A published job past its deadline is shown as Expired even before the DB row is synced. */
export const shownStatus = (j: Job): JobStatus =>
  j.status === "PUBLISHED" && new Date(j.expiresAt).getTime() <= Date.now() ? "EXPIRED" : j.status;
