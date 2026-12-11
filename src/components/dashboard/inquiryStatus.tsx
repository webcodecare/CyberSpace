import type { Dict } from "@/lib/i18n";

export function statusLabel(s: string, t: Dict) {
  if (s === "NEW") return t.dash.statusNew;
  if (s === "IN_PROGRESS") return t.dash.statusInProgress;
  return t.dash.statusDone;
}

export function statusClass(s: string) {
  if (s === "NEW") return "status-badge--new";
  if (s === "IN_PROGRESS") return "status-badge--in-progress";
  return "status-badge--done";
}

/** NEW / IN_PROGRESS / DONE picker, coloured by the current status. */
export function InquiryStatusSelect({
  status,
  disabled,
  onChange,
  style,
  t,
}: {
  status: string;
  disabled: boolean;
  onChange: (status: string) => void;
  style?: React.CSSProperties;
  t: Dict;
}) {
  return (
    <select
      className={`status-select status-select--${status.toLowerCase().replace("_", "-")}`}
      value={status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      style={style}
    >
      <option value="NEW">{t.dash.statusNew}</option>
      <option value="IN_PROGRESS">{t.dash.statusInProgress}</option>
      <option value="DONE">{t.dash.statusDone}</option>
    </select>
  );
}
