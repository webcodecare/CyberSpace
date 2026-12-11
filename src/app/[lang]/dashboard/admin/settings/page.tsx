import { getDict, isLocale } from "@/lib/i18n";
import { notFound } from "next/navigation";
import PageHeader from "@/components/dashboard/PageHeader";
import SettingsClient from "./SettingsClient";

export default async function AdminSettingsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);

  return (
    <div>
      <PageHeader
        title={t.dash.settings}
        subtitle="Control what is visible on the public site and manage Developer API access."
      />
      <SettingsClient t={t} />
    </div>
  );
}
