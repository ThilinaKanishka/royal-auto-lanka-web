"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export default function LoginForm({ denied }: { denied: boolean }) {
  const router = useRouter();
  const [error, setError] = useState(denied ? "This account does not have admin access." : "");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const supabase = createBrowserSupabase();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: String(fd.get("email")).trim(),
      password: String(fd.get("password")),
    });
    if (signInError) {
      setBusy(false);
      setError(signInError.message === "Invalid login credentials" ? "Wrong email or password." : signInError.message);
      return;
    }
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) {
      await supabase.auth.signOut();
      setBusy(false);
      setError("This account does not have admin access.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-panel p-6">
      <label className="block">
        <span className="mb-1.5 block text-sm text-mist">Email</span>
        <input name="email" type="email" autoComplete="username" required className="field" inputMode="email" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm text-mist">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      {error && (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn btn-gold w-full disabled:opacity-60">
        <span className="btn-label">{busy ? "Logging in…" : "Log in"}</span>
      </button>
    </form>
  );
}
