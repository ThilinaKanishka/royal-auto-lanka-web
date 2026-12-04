import type { ReactNode } from "react";
import "./globals.css";

// The real <html> lives in app/[locale]/layout.tsx so it can carry the right
// `lang` attribute. This root layout only passes children through.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
