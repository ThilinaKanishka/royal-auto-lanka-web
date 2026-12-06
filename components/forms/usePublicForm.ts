"use client";

import { useActionState, useRef, useState, startTransition, type FormEvent } from "react";
import type { PublicFormState } from "@/lib/requests";

type Action = (prev: PublicFormState, fd: FormData) => Promise<PublicFormState>;

/**
 * Shared behaviour of the public forms:
 *  - nothing typed is lost when the server finds a mistake (no automatic reset)
 *  - a field's error disappears as soon as it is edited
 *  - `prepare` can add extra data (e.g. compressed photos) before sending
 *  - `submitted` keeps what was sent, to pre-fill the WhatsApp message
 */
export function usePublicForm(action: Action, prepare?: (fd: FormData) => void) {
  const [state, formAction, pending] = useActionState(action, {});
  const [edited, setEdited] = useState<{ for: PublicFormState; names: Set<string> }>({ for: state, names: new Set() });
  const submitted = useRef<FormData | null>(null);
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
      if (pending) return;
      const fd = new FormData(e.currentTarget);
      prepare?.(fd);
      submitted.current = fd;
      startTransition(() => formAction(fd));
    },
    onInput: (e: FormEvent<HTMLFormElement>) => markEdited((e.target as HTMLInputElement).name ?? ""),
    onChange: (e: FormEvent<HTMLFormElement>) => markEdited((e.target as HTMLInputElement).name ?? ""),
  };

  /** A value from the last submission, for the success message. */
  const sent = (name: string) => String(submitted.current?.get(name) ?? "").trim();

  return { state, pending, errors, formProps, markEdited, sent };
}
