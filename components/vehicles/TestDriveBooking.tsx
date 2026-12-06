"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { TestDriveSettings } from "@/lib/test-drive";
import TestDriveForm from "@/components/forms/TestDriveForm";
import { Calendar } from "@/components/ui/icons";

/** "Book a Test Drive" button that opens the booking form below it. */
export default function TestDriveBooking(props: { vehicleId: string; vehicleName: string; settings: TestDriveSettings }) {
  const t = useTranslations("testDrive");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="test-drive"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
        }}
        className="btn btn-gold min-h-12 w-full"
      >
        <Calendar />
        <span className="btn-label">{t("button")}</span>
      </button>
      <div id="test-drive" ref={box} className={open ? "mt-4" : "hidden"}>
        {open && (
          <>
            <p className="mb-3 text-sm text-cream/75">{t("intro")}</p>
            <TestDriveForm {...props} />
          </>
        )}
      </div>
    </div>
  );
}
