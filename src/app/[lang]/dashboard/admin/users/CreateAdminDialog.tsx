"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogFooter,
  DialogForm,
} from "@/components/ui/dialog";
import IconDialogHeader from "@/components/dashboard/IconDialogHeader";
import { Users } from "lucide-react";
import { useCreateAdminMutation } from "@/redux/fetchers/user/userApi";
import type { Dict } from "@/lib/i18n";

const EMPTY = { name: "", email: "", password: "" };

/**
 * "Create admin" dialog. The typed values survive closing and are cleared only after
 * a successful create; the error message is cleared every time the dialog opens.
 */
export default function CreateAdminDialog({
  open,
  onOpenChange,
  t,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  t: Dict;
}) {
  const [createAdmin, { isLoading: creating }] = useCreateAdminMutation();
  const [form, setForm] = useState(EMPTY);
  const [createError, setCreateError] = useState("");

  // Clear the previous error whenever the dialog is opened.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setCreateError("");
  }

  async function createAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreateError("");
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) {
      setCreateError(t.dash.errPwRequired);
      return;
    }
    try {
      await createAdmin(form).unwrap();
      onOpenChange(false);
      setForm(EMPTY);
    } catch (err: unknown) {
      const msg = (err as { data?: { error?: string } })?.data?.error;
      setCreateError(msg ?? "Failed to create admin");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <IconDialogHeader
          tone="blue"
          icon={<Users size={20} strokeWidth={2} color="#fff" />}
          title={t.dash.createAdmin}
          description="New admin account. Password min 6 characters."
        />

        <DialogForm id="create-admin-form" onSubmit={createAdminSubmit} noValidate>
          <DialogBody>
            {createError && <div className="auth-error mb-3">{createError}</div>}

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="pf-field">
                <label htmlFor="ua-name" className="pf-label">
                  {t.dash.name}
                </label>
                <Input
                  id="ua-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  className="pf-input"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="ua-email" className="pf-label">
                  {t.dash.email}
                </label>
                <Input
                  id="ua-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  className="pf-input"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="ua-password" className="pf-label">
                  {t.auth.password}
                </label>
                <Input
                  id="ua-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                  className="pf-input"
                />
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-admin-form" disabled={creating}>
              {creating ? t.dash.saving : t.dash.createAdmin}
            </Button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
