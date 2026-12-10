"use client";

import { useEffect, useState } from "react";
import {
  SOLUTION_LANGS,
  useCreateSolutionShowcaseMutation,
  useGetSolutionCategoriesQuery,
  useUpdateSolutionShowcaseMutation,
  type ShowcaseInput,
  type SolutionLang,
  type SolutionShowcase,
} from "@/redux/fetchers/solution/solutionApi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogForm,
} from "@/components/ui/dialog";
import ImageUpload from "@/components/dashboard/ImageUpload";
import { ReachKeyboard } from "@/components/dashboard/ReachKeyboard";
import { Field, LANG_NAME, LangTabs, Section, errMsg } from "./shared";

interface Form {
  categoryId: string;
  image: string;
  sortOrder: string;
  isActive: boolean;
  desc: Record<SolutionLang, string>;
}

const emptyForm = (categoryId: string): Form => ({
  categoryId,
  image: "",
  sortOrder: "0",
  isActive: true,
  desc: { EN: "", AZ: "", RU: "" },
});

const fromShowcase = (s: SolutionShowcase): Form => {
  const desc = { EN: "", AZ: "", RU: "" };
  for (const t of s.translations) desc[t.lang] = t.description;
  return {
    categoryId: String(s.categoryId),
    image: s.image,
    sortOrder: String(s.sortOrder),
    isActive: s.isActive,
    desc,
  };
};

/** Editor HTML with no text and no image (e.g. "<p></p>") counts as empty. */
const isEmptyHtml = (html: string) =>
  !/<img\s/i.test(html) &&
  !html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();

/** Create / edit dialog for a showcase (image + rich description). `showcase` null = create. */
export default function ShowcaseFormDialog({
  open,
  showcase,
  defaultCategoryId,
  onOpenChange,
}: {
  open: boolean;
  showcase: SolutionShowcase | null;
  defaultCategoryId?: number;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: catData } = useGetSolutionCategoriesQuery({ limit: 100 });
  const categories = catData?.data ?? [];
  const [createShowcase, { isLoading: creating }] = useCreateSolutionShowcaseMutation();
  const [updateShowcase, { isLoading: updating }] = useUpdateSolutionShowcaseMutation();
  const [form, setForm] = useState<Form>(emptyForm(""));
  const [activeLang, setActiveLang] = useState<SolutionLang>("EN");
  const [error, setError] = useState("");
  // Remounts the editors whenever the dialog opens, so each one starts from the loaded content.
  const [session, setSession] = useState(0);
  const busy = creating || updating;
  const set = <K extends Exclude<keyof Form, "desc">>(k: K, v: Form[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const setDesc = (l: SolutionLang, v: string) =>
    setForm((f) => ({ ...f, desc: { ...f.desc, [l]: v } }));

  useEffect(() => {
    if (!open) return;
    setForm(
      showcase
        ? fromShowcase(showcase)
        : emptyForm(defaultCategoryId ? String(defaultCategoryId) : ""),
    );
    setActiveLang("EN");
    setError("");
    setSession((n) => n + 1);
  }, [open, showcase, defaultCategoryId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.categoryId) return setError("Please select a solution category.");
    if (!form.image) return setError("Image is required. Please upload one.");
    const order = Number(form.sortOrder);
    if (!Number.isInteger(order) || order < 0) return setError("Display order must be 0 or more.");
    if (isEmptyHtml(form.desc.EN)) {
      setActiveLang("EN");
      return setError("English description is required.");
    }

    // English is mandatory (fallback language); AZ / RU are sent only when written.
    const translations: ShowcaseInput["translations"] = SOLUTION_LANGS.filter(
      (l) => !isEmptyHtml(form.desc[l]),
    ).map((l) => ({ lang: l, description: form.desc[l] }));

    const body: ShowcaseInput = {
      categoryId: Number(form.categoryId),
      image: form.image,
      isActive: form.isActive,
      sortOrder: order,
      translations,
    };
    try {
      if (showcase) await updateShowcase({ id: showcase.id, body }).unwrap();
      else await createShowcase(body).unwrap();
      toast.success(showcase ? "Showcase updated" : "Showcase created");
      onOpenChange(false);
    } catch (err) {
      setError(errMsg(err, "Save failed. Please try again."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent size="xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{showcase ? "Edit Showcase" : "New Showcase"}</DialogTitle>
          <DialogDescription>
            An image with a description, shown in a zigzag layout on the chosen solution category
            page. Fields marked * are required.
          </DialogDescription>
        </DialogHeader>
        <DialogForm id="solution-showcase-form" onSubmit={submit} noValidate>
          <DialogBody>
            {error && (
              <p className="pf-alert pf-alert--error" role="alert">
                {error}
              </p>
            )}
            <div className="pm-form">
              <div className="pm-form__col">
                <Section
                  n={1}
                  title="Description"
                  hint="English is required and is shown when a visitor's language has no translation."
                >
                  <Field label="Solution category *" id="sc-category">
                    <Select
                      value={form.categoryId}
                      onValueChange={(v) => set("categoryId", v)}
                      disabled={busy}
                    >
                      <SelectTrigger id="sc-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div style={{ marginTop: 16 }}>
                    <LangTabs
                      active={activeLang}
                      onChange={setActiveLang}
                      filled={(l) => !isEmptyHtml(form.desc[l])}
                    />
                  </div>
                  <span className="pf-label">
                    Description ({LANG_NAME[activeLang]}){activeLang === "EN" ? " *" : ""}
                  </span>
                  <ReachKeyboard
                    key={`${session}-${activeLang}`}
                    initialValue={form.desc[activeLang]}
                    onChange={(html) => setDesc(activeLang, html)}
                    placeholder="Write the description…"
                    minHeight={260}
                  />
                </Section>
              </div>

              <div className="pm-form__col">
                <Section n={2} title="Image & status">
                  <ImageUpload
                    value={form.image}
                    onChange={(v) => set("image", v)}
                    disabled={busy}
                    label="Image *"
                    hint="Landscape JPG, PNG or WebP · max 5 MB"
                  />
                  <Field label="Display order" id="sc-order" mt>
                    <Input
                      id="sc-order"
                      className="pf-input"
                      type="number"
                      min={0}
                      value={form.sortOrder}
                      disabled={busy}
                      onChange={(e) => set("sortOrder", e.target.value)}
                    />
                    <span className="pf-hint">
                      Lower numbers come first. You can also reorder in the list.
                    </span>
                  </Field>
                  <label className="check" style={{ marginTop: 16 }}>
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      disabled={busy}
                      onChange={(e) => set("isActive", e.target.checked)}
                    />
                    <span>Active (visible on the public website)</span>
                  </label>
                </Section>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="solution-showcase-form" disabled={busy}>
              {busy ? "Saving…" : showcase ? "Save Changes" : "Create Showcase"}
            </Button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
