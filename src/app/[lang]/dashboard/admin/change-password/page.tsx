import { getDict, isLocale } from "@/lib/i18n";
import { notFound } from "next/navigation";
import PageHeader from "@/components/dashboard/PageHeader";
import ChangePasswordForm from "@/components/dashboard/ChangePasswordForm";

export default async function AdminChangePasswordPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <div>
      <PageHeader title={t.dash.changePassword} subtitle="Update your admin account password." />
      <ChangePasswordForm t={t} />
    </div>
  );
}
