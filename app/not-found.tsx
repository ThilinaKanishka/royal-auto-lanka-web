import Link from "next/link";
import messages from "@/messages/en.json";

// Fallback for URLs outside any language (rare: the proxy redirects "/" to /en).
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col items-center justify-center gap-6 bg-ink p-6 text-center text-cream">
        <h1 className="display-lg caps">{messages.notFound.heading}</h1>
        <p className="text-mist">{messages.notFound.text}</p>
        <Link href="/en" className="btn btn-gold">
          <span className="btn-label">{messages.notFound.back}</span>
        </Link>
      </body>
    </html>
  );
}
