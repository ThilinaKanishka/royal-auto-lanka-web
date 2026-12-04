"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { frameUrl, type FrameManifest } from "@/lib/frameSequence";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useIntro } from "@/components/intro/IntroContext";
import SplitWords from "@/components/ui/SplitWords";
import { useFrameSequence } from "./useFrameSequence";

// Frames: /public/frames/hero  (from /public/videos/hero.mp4), passed in as `manifest` (null until the video is added)
const SCROLL_LENGTH = 3; // how many screen-heights the hero stays pinned

/** Where each heading takes over, as a fraction of the pinned scroll */
const CHAPTERS = [0, 0.3, 0.64];

export default function HeroSequence({ manifest }: { manifest: FrameManifest | null }) {
  const t = useTranslations("hero");
  const reduced = useReducedMotion();
  const { introDone } = useIntro();

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introWrapRef = useRef<HTMLDivElement>(null);
  const zoomWrapRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const line1Ref = useRef<HTMLDivElement>(null);
  const line1InnerRef = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLParagraphElement>(null);
  const line3Ref = useRef<HTMLParagraphElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  const { status, setProgress } = useFrameSequence(manifest, canvasRef, { enabled: !reduced });

  // Scroll-driven timeline: frames + headings + progress rail
  useEffect(() => {
    if (reduced || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const words2 = line2Ref.current!.querySelectorAll("[data-word]");
      const words3 = line3Ref.current!.querySelectorAll("[data-word]");
      gsap.set([words2, words3], { autoAlpha: 0, yPercent: 70 });
      gsap.set([line2Ref.current, line3Ref.current], { autoAlpha: 1 });

      const frame = { p: 0 };
      const steps = railRef.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [];
      const setActive = (p: number) => {
        const active = CHAPTERS.reduce((acc, start, i) => (p >= start ? i : acc), 0);
        steps.forEach((el, i) => el.toggleAttribute("data-active", i === active));
      };
      setActive(0);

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

      tl.to(
        frame,
        {
          p: 1,
          duration: 1,
          onUpdate: () => {
            setProgress(frame.p);
            setActive(frame.p);
          },
        },
        0,
      )
        .fromTo(fillRef.current, { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0)
        .fromTo(zoomWrapRef.current, { scale: 1 }, { scale: 1.12, duration: 1 }, 0)
        .to(cueRef.current, { autoAlpha: 0, duration: 0.04 }, 0.02)
        // 1 → out
        .to(line1Ref.current, { autoAlpha: 0, y: -70, duration: 0.1, ease: "power2.in" }, 0.17)
        // 2 → in / out
        .to(words2, { autoAlpha: 1, yPercent: 0, duration: 0.1, stagger: 0.012, ease: "power3.out" }, CHAPTERS[1])
        .to(line2Ref.current, { autoAlpha: 0, y: -70, duration: 0.1, ease: "power2.in" }, 0.52)
        // 3 → in, stays
        .to(words3, { autoAlpha: 1, yPercent: 0, duration: 0.1, stagger: 0.012, ease: "power3.out" }, CHAPTERS[2])
        // darken towards the next scene
        .fromTo(fadeRef.current, { opacity: 0 }, { opacity: 0.55, duration: 0.12 }, 0.88);
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced, setProgress]);

  // Entrance animation once the logo intro has finished
  useEffect(() => {
    if (reduced || !introDone || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const words = line1InnerRef.current!.querySelectorAll("[data-word]");
      gsap
        .timeline({ delay: 0.15 })
        .fromTo(introWrapRef.current, { scale: 1.1, opacity: 0.3 }, { scale: 1, opacity: 1, duration: 2.6, ease: "power2.out" }, 0)
        .fromTo(eyebrowRef.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: "expo.out" }, 0.35)
        .set(line1InnerRef.current, { autoAlpha: 1 }, 0.4)
        .fromTo(words, { autoAlpha: 0, yPercent: 80 }, { autoAlpha: 1, yPercent: 0, duration: 1.8, stagger: 0.1, ease: "expo.out" }, 0.4)
        .fromTo(railRef.current, { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 1.2, ease: "expo.out" }, 0.9)
        .fromTo(cueRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2 }, 1.3);
    }, sectionRef);
    return () => ctx.revert();
  }, [introDone, reduced]);

  /* ---------- Reduced motion: a calm, static version ---------- */
  if (reduced) {
    return (
      <section className="relative flex min-h-svh items-end overflow-hidden bg-ink">
        {manifest ? (
          <Image
            src={frameUrl(manifest, "desktop", Math.floor(manifest.frameCount * 0.5), false)}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <div className="placeholder-gradient absolute inset-0" />
        )}
        <Overlays />
        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-5 pt-32 pb-24 sm:px-8">
          <p className="eyebrow mb-6">{t("eyebrow")}</p>
          <h1 className="display-xl caps max-w-[60rem]">{t("line1")}</h1>
          <p className="display-md caps mt-8 max-w-3xl text-cream/85">{t("line2")}</p>
          <p className="display-md caps mt-3 max-w-3xl text-gold-light">{t("line3")}</p>
        </div>
      </section>
    );
  }

  /* ---------- Full cinematic version ---------- */
  return (
    <section ref={sectionRef} className="relative h-svh w-full overflow-hidden bg-ink">
      {/* Only the first frame is preloaded; React moves these tags into <head> */}
      {manifest && (
        <>
          <link rel="preload" as="image" href={frameUrl(manifest, "desktop", 0)} media="(min-width: 768px)" fetchPriority="high" />
          <link rel="preload" as="image" href={frameUrl(manifest, "mobile", 0)} media="(max-width: 767px)" fetchPriority="high" />
        </>
      )}
      <div ref={introWrapRef} className="absolute inset-0 will-change-transform">
        <div ref={zoomWrapRef} className="absolute inset-0 will-change-transform">
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${status === "ready" ? "opacity-100" : "opacity-0"}`}
            aria-hidden
          />
          {status === "missing" && <div className="placeholder-gradient absolute inset-0" />}
        </div>
      </div>
      <Overlays />
      <div ref={fadeRef} className="pointer-events-none absolute inset-0 bg-ink opacity-0" />

      {/* Progress rail */}
      <div
        ref={railRef}
        data-reveal
        className="absolute top-1/2 left-3 z-10 flex -translate-y-1/2 items-center gap-3 sm:left-8"
        aria-hidden
      >
        <div className="relative h-32 w-px bg-cream/15 sm:h-44">
          <div ref={fillRef} className="absolute inset-0 origin-top scale-y-0 bg-gold" />
        </div>
        <ol className="hidden flex-col gap-7 font-[family-name:var(--font-cinzel)] text-xs tracking-[0.2em] sm:flex">
          {CHAPTERS.map((_, i) => (
            <li
              key={i}
              data-step
              className="text-cream/30 transition-all duration-700 data-[active]:translate-x-1 data-[active]:text-gold"
            >
              0{i + 1}
            </li>
          ))}
        </ol>
      </div>

      {/* Headings: all three share one grid cell and swap while scrolling */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-[17svh] pl-9 sm:px-8 sm:pl-24 lg:pl-28">
        <div className="grid [&>*]:min-w-0">
          <div ref={line1Ref} className="self-end [grid-area:1/1]">
            <p ref={eyebrowRef} data-reveal className="eyebrow mb-5 sm:mb-7">
              {t("eyebrow")}
            </p>
            <h1 className="display-xl caps max-w-[60rem]">
              <span ref={line1InnerRef} data-reveal className="block">
                <SplitWords text={t("line1")} />
              </span>
            </h1>
          </div>
          <p ref={line2Ref} data-reveal className="display-xl caps max-w-[60rem] self-end [grid-area:1/1]">
            <SplitWords text={t("line2")} />
          </p>
          <p ref={line3Ref} data-reveal className="display-xl caps max-w-[60rem] self-end text-gold-light [grid-area:1/1]">
            <SplitWords text={t("line3")} />
          </p>
        </div>
      </div>

      {/* Scroll cue */}
      <div
        ref={cueRef}
        data-reveal
        className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-3 text-cream/60"
        aria-hidden
      >
        <span className="btn-label text-xs">{t("scroll")}</span>
        <span className="relative block h-12 w-px overflow-hidden bg-cream/15">
          <span className="scroll-cue-line absolute inset-0 bg-gold" />
        </span>
      </div>
    </section>
  );
}

function Overlays() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_40%,rgba(17,22,25,0.85)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-ink via-ink/55 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-linear-to-r from-ink/70 to-transparent" />
      <div className="grain pointer-events-none absolute inset-0" />
    </>
  );
}
