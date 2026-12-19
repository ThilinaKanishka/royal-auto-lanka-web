import type { SVGProps } from "react";
import type { ToolKey } from "@/lib/tools";

const base = { viewBox: "0 0 24 24", width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

const PATHS: Record<string, string> = {
  carFinder: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11.5l2 2 3.5-3.5",
  ownershipCost: "M4 20V10M10 20V4M16 20v-7M21 20H3",
  gradeComparison: "M4 5h16v14H4zM4 10h16M10 5v14M13 13.5l1.5 1.5 3-3",
  vehicleComparison: "M9 4v16M15 4v16M4 8h5M4 16h5M15 8h5M15 16h5",
  shippingSchedule: "M3 17l2 3h14l2-3-9-3zM6 14V8h12v6M10 8V4h4v4",
  manufactureYear: "M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4M8 14h3M8 17h6",
  taxCalculator: "M6 3h12v18H6zM9 7h6M9 11h.01M12 11h.01M15 11h.01M9 14h.01M12 14h.01M15 14h.01M9 17h.01M12 17h3",
  fuelCalculator: "M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M4 21h12M8 8h4M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3",
  auctionSheet: "M6 3h9l4 4v14H6zM15 3v4h4M9 11h6M9 14h6M9 17h3",
};

export default function ToolIcon({ tool, ...p }: { tool: ToolKey | string } & SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...p}>
      <path d={PATHS[tool] ?? PATHS.gradeComparison} />
    </svg>
  );
}
