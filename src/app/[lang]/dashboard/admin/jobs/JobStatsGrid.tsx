import { Briefcase, Users, CheckCircle2, Clock, Inbox } from "lucide-react";

interface JobStatValues {
  totalJobs?: number;
  activeJobs?: number;
  expiredJobs?: number;
  totalApplications?: number;
  pendingApplications?: number;
}

/** Five summary tiles at the top of Job Management. */
export default function JobStatsGrid({
  stats,
  loading,
}: {
  stats: JobStatValues | undefined;
  loading: boolean;
}) {
  const tiles = [
    {
      label: "Total Vacancies",
      value: stats?.totalJobs,
      icon: <Briefcase size={20} />,
      tone: "blue",
    },
    {
      label: "Active Jobs",
      value: stats?.activeJobs,
      icon: <CheckCircle2 size={20} />,
      tone: "green",
    },
    { label: "Expired Jobs", value: stats?.expiredJobs, icon: <Clock size={20} />, tone: "amber" },
    {
      label: "Total Applications",
      value: stats?.totalApplications,
      icon: <Users size={20} />,
      tone: "violet",
    },
    {
      label: "Pending Applications",
      value: stats?.pendingApplications,
      icon: <Inbox size={20} />,
      tone: "cyan",
    },
  ];

  return (
    <div className="stat-grid">
      {tiles.map((s) => (
        <div key={s.label} className={`stat-card stat-card--${s.tone}`}>
          <div className="stat-card__icon">{s.icon}</div>
          <div className="stat-card__body">
            <div className="stat-card__label">{s.label}</div>
            <div className="stat-card__value">
              {loading || s.value === undefined ? <span className="skel skel--sm" /> : s.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
