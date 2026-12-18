import { stopRemindersByToken } from "@/lib/data/service-books";

/**
 * One-click "Unsubscribe" used by email apps for reminder emails. People who
 * click the link in the email go to their service book page instead, where a
 * button turns reminders off.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  await stopRemindersByToken(token);
  return new Response(null, { status: 200 });
}
