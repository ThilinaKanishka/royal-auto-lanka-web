"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteCategory, moveCategory, saveCategory } from "@/app/admin/actions/articles";
import type { FormState } from "@/lib/admin/forms";
import type { AdminCategory } from "@/lib/admin/articles";
import LocalizedField from "./LocalizedField";
import { Notice } from "./ui";
import { IconArrowDown, IconArrowUp, IconEdit, IconTrash } from "./icons";

export default function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<FormState>) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.message ?? "Could not save");
    });
  }

  return (
    <div className="space-y-6">
      {error && <Notice tone="error">{error}</Notice>}
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel">
        {categories.map((c, i) => (
          <li key={c.id} className="p-3 sm:p-4">
            {editing === c.id ? (
              <CategoryForm category={c} onDone={() => setEditing(null)} />
            ) : (
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{c.name.en}</p>
                  <p className="truncate text-xs text-mist">
                    <span lang="si">{c.name.si || "—"}</span> · <span lang="ta">{c.name.ta || "—"}</span> · {c.articles} article{c.articles === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <IconBtn label="Move up" disabled={pending || i === 0} onClick={() => run(() => moveCategory(c.id, -1))}>
                    <IconArrowUp className="rotate-90" />
                  </IconBtn>
                  <IconBtn label="Move down" disabled={pending || i === categories.length - 1} onClick={() => run(() => moveCategory(c.id, 1))}>
                    <IconArrowDown className="rotate-90" />
                  </IconBtn>
                  <IconBtn label="Edit" onClick={() => setEditing(c.id)}>
                    <IconEdit />
                  </IconBtn>
                  <IconBtn
                    label="Delete"
                    danger
                    disabled={pending}
                    onClick={() => {
                      if (confirm(`Delete the category “${c.name.en}”? Its ${c.articles} article(s) will have no category.`)) run(() => deleteCategory(c.id));
                    }}
                  >
                    <IconTrash />
                  </IconBtn>
                </div>
              </div>
            )}
          </li>
        ))}
        {categories.length === 0 && <li className="p-6 text-center text-sm text-mist">No categories yet.</li>}
      </ul>

      <div className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Add a category</h2>
        <CategoryForm key={categories.length} />
      </div>
    </div>
  );
}

function CategoryForm({ category, onDone }: { category?: AdminCategory; onDone?: () => void }) {
  const [state, action, saving] = useActionState<FormState, FormData>(async (prev, fd) => {
    const res = await saveCategory(category?.id ?? null, prev, fd);
    if (res.ok) onDone?.();
    return res;
  }, {});
  return (
    <form action={action} className="space-y-3">
      <LocalizedField name="name" label="Name" required defaultValue={category?.name} error={state.errors?.["name.en"]} maxLength={60} />
      <input type="hidden" name="slug" value={category?.slug ?? ""} />
      {state.message && !state.ok && <p className="text-sm text-red-300">{state.message}</p>}
      {state.ok && !category && <p className="text-sm text-emerald-300">{state.message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn btn-gold min-h-11 px-6 disabled:opacity-60">
          <span className="btn-label">{saving ? "Saving…" : category ? "Save" : "Add category"}</span>
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className="btn btn-ghost min-h-11 px-6">
            <span className="btn-label">Cancel</span>
          </button>
        )}
      </div>
    </form>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid h-10 w-10 place-items-center rounded-full disabled:opacity-30 ${danger ? "text-red-300 hover:bg-red-500/10" : "text-cream/70 hover:bg-cream/10 hover:text-cream"}`}
    >
      {children}
    </button>
  );
}
