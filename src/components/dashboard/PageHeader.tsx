/** Dashboard page title row: title, optional subtitle, optional action on the right. */
export default function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="dash-page-header">
      <div>
        <h1 className="dash-page-title">{title}</h1>
        {subtitle !== undefined && <p className="dash-page-sub">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
