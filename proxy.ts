import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Redirects "/" to the visitor's language (/en, /si or /ta), remembers the
// choice in a cookie and adds hreflang "Link" headers for search engines.
export default createMiddleware(routing);

export const config = {
  // Skip Next.js internals, API routes and any file with an extension (images, frames, videos …)
  matcher: "/((?!api|_next|_vercel|.*\..*).*)",
};
