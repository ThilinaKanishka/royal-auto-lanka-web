"use client";

import { Document } from "@/components/ui/icons";

/** Opens the browser's print dialog, where "Save as PDF" downloads the report. */
export default function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-gold">
      <Document />
      <span className="btn-label">{label}</span>
    </button>
  );
}
