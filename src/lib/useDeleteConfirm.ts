"use client";

import { useState } from "react";

/**
 * State for a "Delete this …?" confirmation dialog.
 * `prompt(id)` opens it; `confirm()` runs `remove(id)`. On success the dialog closes and
 * the pending id is cleared; on failure the dialog only closes.
 */
export function useDeleteConfirm<Id>(remove: (id: Id) => Promise<unknown>) {
  const [open, setOpen] = useState(false);
  const [pendingId, setPendingId] = useState<Id | null>(null);

  function prompt(id: Id) {
    setPendingId(id);
    setOpen(true);
  }

  async function confirm() {
    if (pendingId == null) return;
    try {
      await remove(pendingId);
      setOpen(false);
      setPendingId(null);
    } catch {
      setOpen(false);
    }
  }

  return { open, setOpen, prompt, confirm };
}
