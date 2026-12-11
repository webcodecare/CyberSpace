import { DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

/**
 * Dialog header with a coloured icon tile beside the title and description.
 * `tone` picks the `dlg-hdr-icon--{tone}` colour.
 */
export default function IconDialogHeader({
  icon,
  tone,
  title,
  description,
}: {
  icon: React.ReactNode;
  tone: "blue" | "green" | "amber" | "cyan";
  title: React.ReactNode;
  description: React.ReactNode;
}) {
  return (
    <DialogHeader>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div className={`dlg-hdr-icon dlg-hdr-icon--${tone}`}>{icon}</div>
        <div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
      </div>
    </DialogHeader>
  );
}
