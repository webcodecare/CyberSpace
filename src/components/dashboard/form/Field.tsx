/** Labelled form field used by the admin dialogs. `mt` adds the standard 16px top gap. */
export function Field({
  label,
  id,
  children,
  mt,
}: {
  label: string;
  id: string;
  children: React.ReactNode;
  mt?: boolean;
}) {
  return (
    <div className="pf-field" style={mt ? { marginTop: 16 } : undefined}>
      <label htmlFor={id} className="pf-label">
        {label}
      </label>
      {children}
    </div>
  );
}

/** Numbered section ("1 Basics", "2 Content", …) inside a large admin dialog. */
export function FormSection({
  n,
  title,
  hint,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="pm-section">
      <header className="pm-section__head">
        <span className="pm-section__n">{n}</span>
        <div>
          <h3>{title}</h3>
          {hint && <p>{hint}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
