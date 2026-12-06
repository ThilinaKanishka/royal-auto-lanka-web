"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { REQUEST_STATUSES, type RequestStatus } from "@/lib/requests";

type Result = { ok: boolean; message?: string };

export async function setRequestStatus(id: string, status: RequestStatus): Promise<Result> {
  await requireAdmin();
  if (!REQUEST_STATUSES.includes(status)) return { ok: false, message: "Unknown status" };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("requests").update({ status }).eq("id", id);
  return error ? { ok: false, message: error.message } : { ok: true };
}

export async function saveRequestNotes(id: string, notes: string): Promise<Result> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("requests").update({ admin_notes: notes.slice(0, 5000) }).eq("id", id);
  return error ? { ok: false, message: error.message } : { ok: true, message: "Notes saved." };
}

/** Deletes the request and its photos. */
export async function deleteRequest(id: string): Promise<Result> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("requests").select("photos").eq("id", id).maybeSingle();
  const { error } = await supabase.from("requests").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  if (data?.photos?.length) await supabase.storage.from("requests").remove(data.photos);
  return { ok: true };
}
