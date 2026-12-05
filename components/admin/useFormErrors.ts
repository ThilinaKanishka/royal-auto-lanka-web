"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { FormState } from "@/lib/admin/forms";

/**
 * Shared admin-form behaviour:
 *  - submit without React's automatic form reset (nothing typed is lost when
 *    the server finds a mistake)
 *  - hide a field's error as soon as that field is edited
 */
export function useAdminForm(state: FormState, formAction: (fd: FormData) => void, blocked = false) {
  const [, startTransition] = useTransition();
  const [edited, setEdited] = useState<{ for: FormState; names: Set<string> }>({ for: state, names: new Set() });
  const editedNames = edited.for === state ? edited.names : new Set<string>();
  const errors = Object.fromEntries(Object.entries(state.errors ?? {}).filter(([k]) => !editedNames.has(k)));

  const markEdited = (name: string) => {
    if (!name || !state.errors?.[name] || editedNames.has(name)) return;
    setEdited({ for: state, names: new Set(editedNames).add(name) });
  };

  const formProps = {
    noValidate: true,
    onSubmit(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
      if (blocked) return;
      const fd = new FormData(e.currentTarget);
      startTransition(() => formAction(fd));
    },
    onInput: (e: FormEvent<HTMLFormElement>) => markEdited((e.target as unknown as HTMLInputElement).name ?? ""),
    onChange: (e: FormEvent<HTMLFormElement>) => markEdited((e.target as unknown as HTMLInputElement).name ?? ""),
  };

  return { errors, formProps, markEdited };
}
