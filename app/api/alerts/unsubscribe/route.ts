import { unsubscribeToken } from "@/lib/alerts";

/**
 * One-click unsubscribe used by email apps (the "Unsubscribe" button Gmail
 * shows next to the sender). People clicking the link in the email go to the
 * /[locale]/alerts/unsubscribe page instead.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  await unsubscribeToken(token);
  return new Response(null, { status: 200 });
}
