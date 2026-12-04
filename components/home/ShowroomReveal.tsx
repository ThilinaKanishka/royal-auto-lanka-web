"use client";

import { useEffect, useRef, type RefObject } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { gsap } from "@/lib/gsap";
import { frameUrl, type FrameManifest } from "@/lib/frameSequence";
import { useReducedMotion } from "@/lib/useReducedMotion";
import SplitWords from "@/components/ui/SplitWords";
import { ArrowRight } from "@/components/ui/icons";
import { useFrameSequence, type SequenceStatus } from "./useFrameSequence";

// Frames: /public/frames/showroom  (from /public/videos/showroom.mp4), passed in as `manifest` (null until the video is added)
const SCROLL_LENGTH = 2.2;

export default function ShowroomReveal({ manifest }: { manifest: FrameManifest | null }) {
  const t = useTranslations("showroom");
  const reduced = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  const { status, setProgress } = useFrameSequence(manifest, canvasRef, { enabled: !reduced });

  useEffect(() => {
    if (reduced || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const words = headingRef.current!.querySelectorAll("[data-word]");
      gsap.set(words, { autoAlpha: 0, yPercent: 70 });
      gsap.set(headingRef.current, { autoAlpha: 1 });
      const frame = { p: 0 };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * SCROLL_LENGTH}`,
          pin: true,
          scrub: 1.2,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      tl.to(frame, { p: 1, duration: 1, onUpdate: () => setProgress(frame.p) }, 0)
        .fromTo(stageRef.current, { scale: 1.08 }, { scale: 1, duration: 1 }, 0)
        // placeholder scene (only present until showroom.mp4 is added)
        .fromTo("[data-spot]", { autoAlpha: 0, scaleX: 0.6 }, { autoAlpha: 1, scaleX: 1, duration: 0.4, ease: "power2.out" }, 0)
        .fromTo("[data-car]", { autoAlpha: 0, y: 50, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "power2.out" }, 0.08)
        .fromTo("[data-floor]", { autoAlpha: 0, scaleX: 0.2 }, { autoAlpha: 1, scaleX: 1, duration: 0.4, ease: "power2.out" }, 0.15)
        // copy
        .to("[data-car]", { opacity: 0.45, duration: 0.2 }, 0.42)
        .fromTo(eyebrowRef.current, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.42)
        .to(words, { autoAlpha: 1, yPercent: 0, duration: 0.14, stagger: 0.02, ease: "power3.out" }, 0.46)
        .fromTo(textRef.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.64)
        .fromTo(ctaRef.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.7);
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced, setProgress]);

  if (reduced) {
    return (
      <section className="relative flex min-h-svh items-end justify-center overflow-hidden bg-ink">
        {manifest ? (
          <Image
            src={frameUrl(manifest, "desktop", manifest.frameCount - 1, false)}
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <ShowroomPlaceholder status="missing" />
        )}
        <Shade />
        <Copy t={t} />
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="relative h-svh w-full overflow-hidden bg-ink">
      <div ref={stageRef} className="absolute inset-0 will-change-transform">
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${status === "ready" ? "opacity-100" : "opacity-0"}`}
          aria-hidden
        />
        <ShowroomPlaceholder status={status} animated />
      </div>
      <Shade />
      <Copy t={t} refs={{ eyebrowRef, headingRef, textRef, ctaRef }} animated />
    </section>
  );
}

/** Spotlight + car line-art: stands in for the showroom video until it is added. */
function ShowroomPlaceholder({ status, animated = false }: { status: SequenceStatus; animated?: boolean }) {
  // Always rendered (so the scroll timeline can bind to it) and faded out
  // once real frames are available.
  const hidden = animated ? "opacity-0" : "";
  return (
    <div
      className={`absolute inset-0 bg-[#0c1013] transition-opacity duration-1000 ${status === "ready" ? "opacity-0" : "opacity-100"}`}
      aria-hidden
    >
      {/* light cone */}
      <div
        data-spot
        className={`absolute inset-x-0 top-0 mx-auto h-[85%] w-[min(1100px,140vw)] origin-top bg-[radial-gradient(50%_100%_at_50%_0%,rgba(236,232,220,0.20),rgba(181,154,110,0.08)_45%,transparent_75%)] ${hidden}`}
      />
      {/* car */}
      <div className="absolute inset-x-0 top-[22%] mx-auto w-[min(700px,84vw)] sm:top-[13%]">
        <div data-car className={hidden}>
          <Image src="/images/car-lineart.png" alt="" width={1380} height={444} sizes="(min-width: 1024px) 880px, 86vw" className="h-auto w-full opacity-90" />
        </div>
        <div
          data-floor
          className={`mx-auto mt-1 h-px w-[110%] -translate-x-[4.5%] bg-linear-to-r from-transparent via-gold to-transparent ${hidden}`}
        />
      </div>
      <div className="grain absolute inset-0" />
    </div>
  );
}

function Shade() {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-ink via-ink/70 to-transparent" />
    </>
  );
}

type CopyRefs = {
  eyebrowRef: RefObject<HTMLParagraphElement | null>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  textRef: RefObject<HTMLParagraphElement | null>;
  ctaRef: RefObject<HTMLDivElement | null>;
};

function Copy({
  t,
  refs,
  animated = false,
}: {
  t: ReturnType<typeof useTranslations<"showroom">>;
  refs?: CopyRefs;
  animated?: boolean;
}) {
  const reveal = animated ? { "data-reveal": true } : {};
  return (
    <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-end px-5 pt-32 pb-[12svh] text-center sm:px-8">
      <p ref={refs?.eyebrowRef} {...reveal} className="eyebrow mb-5">
        {t("eyebrow")}
      </p>
      <h2 ref={refs?.headingRef} {...reveal} className="display-lg caps max-w-4xl">
        <SplitWords text={t("heading")} />
      </h2>
      <p ref={refs?.textRef} {...reveal} className="mt-6 max-w-xl text-base text-cream/75 sm:text-lg">
        {t("text")}
      </p>
      <div ref={refs?.ctaRef} {...reveal} className="mt-9">
        <Link href="/inventory" className="btn btn-gold group">
          <span className="btn-label">{t("cta")}</span>
          <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
