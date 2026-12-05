import type { ReactNode } from "react";
import Reveal from "./Reveal";

/** Page title block used at the top of inner pages (inventory, articles, tools…). */
export default function PageHero({ eyebrow, heading, intro, children }: { eyebrow: string; heading: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_0%,rgba(181,154,110,0.12),transparent_70%)]" />
      <Reveal className="relative mx-auto max-w-[1400px] px-5 pt-36 pb-14 sm:px-8 sm:pt-44 sm:pb-16">
        <p data-reveal className="eyebrow mb-5">{eyebrow}</p>
        <h1 data-reveal className="display-lg caps max-w-4xl">{heading}</h1>
        {intro && (
          <div data-reveal className="mt-8 max-w-2xl text-lg text-cream/75">
            {intro}
          </div>
        )}
        {children && <div data-reveal className="mt-8">{children}</div>}
      </Reveal>
    </section>
  );
}
