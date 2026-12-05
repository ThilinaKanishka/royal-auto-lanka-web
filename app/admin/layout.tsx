import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cinzel, Inter, Noto_Sans_Sinhala, Noto_Sans_Tamil } from "next/font/google";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// For typing Sinhala / Tamil in the admin forms
const sansSi = Noto_Sans_Sinhala({ subsets: ["sinhala"], variable: "--font-sans-si", display: "swap", preload: false });
const sansTa = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-sans-ta", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Royal Auto Lanka" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#111619",
  colorScheme: "dark",
};

// The admin panel is in English and has its own <html> (the public site's
// <html> lives in app/[locale]/layout.tsx).
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={[cinzel, inter, sansSi, sansTa].map((f) => f.variable).join(" ")}>
      <body className="admin min-h-svh bg-ink text-cream antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
