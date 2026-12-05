import { z } from "zod";

/** Result of an admin Server Action that a form shows. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

/** {en, si, ta} text; only English can be required. */
export const localizedText = (required: boolean, label: string, max = 5000) =>
  z.object({
    en: required ? z.string().trim().min(1, `${label} (English) is required`).max(max) : z.string().trim().max(max),
    si: z.string().trim().max(max),
    ta: z.string().trim().max(max),
  });

export function readLocalized(fd: FormData, name: string) {
  const s = (k: string) => String(fd.get(k) ?? "");
  return { en: s(`${name}.en`), si: s(`${name}.si`), ta: s(`${name}.ta`) };
}

/** Field errors keyed by path ("title.en"), first message per field. */
export function zodErrors(error: z.ZodError): FormState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[issue.path.join(".")] ??= issue.message;
  return { ok: false, message: "Please fix the highlighted fields.", errors };
}

export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
