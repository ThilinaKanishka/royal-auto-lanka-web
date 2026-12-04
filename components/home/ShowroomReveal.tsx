"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/lib/useReducedMotion";
import SplitWords from "@/components/ui/SplitWords";
import { ArrowRight } from "@/components/ui/icons";
import CoverImage from "@/components/ui/CoverImage";

const SCROLL_LENGTH = 2.2;

/** The ceiling spotlight in /public/images/showroom.webp (percent of image width / height) */
const SPOT = { x: 50, y: 2 };

export default function ShowroomReveal() {
  const t = useTranslations("showroom");
  const reduced = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const words = headingRef.current!.querySelectorAll("[data-word]");
      gsap.set(words, { autoAlpha: 0, yPercent: 70 });
      gsap.set(headingRef.current, { autoAlpha: 1 });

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

      tl.fromTo(stageRef.current, { scale: 1.08 }, { scale: 1, duration: 1 }, 0)
        // the spotlight switches on, its beam pours down, the car comes out of the dark
        .fromTo("[data-lamp]", { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.12, ease: "power2.out" }, 0)
        .fromTo("[data-beam]", { autoAlpha: 0, scaleY: 0.15 }, { autoAlpha: 1, scaleY: 1, duration: 0.3, ease: "power2.out" }, 0.06)
        .fromTo("[data-veil]", { opacity: 0.88 }, { opacity: 0, duration: 0.34, ease: "power1.inOut" }, 0.08)
        // copy: dim the car a little so the text reads
        .to("[data-veil]", { opacity: 0.4, duration: 0.2 }, 0.44)
        .fromTo(eyebrowRef.current, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.42)
        .to(words, { autoAlpha: 1, yPercent: 0, duration: 0.14, stagger: 0.02, ease: "power3.out" }, 0.46)
        .fromTo(textRef.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.64)
        .fromTo(ctaRef.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.7);
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced]);

  if (reduced) {
    return (
      <section className="relative flex min-h-svh items-end justify-center overflow-hidden bg-ink">
        <ShowroomImage veil={0.35} />
        <Shade />
        <Copy t={t} />
      </section>
    );
  }

  return (
    // Plain wrapper: GSAP moves the pinned <section> into a spacer element, so
    // React must remove this wrapper (not the section) when leaving the page.
    <div>
      <section ref={sectionRef} className="relative h-svh w-full overflow-hidden bg-ink">
        <div ref={stageRef} className="absolute inset-0 origin-[50%_40%] will-change-transform">
          <ShowroomImage veil={0.88} />
        </div>
        <Shade />
        <Copy t={t} refs={{ eyebrowRef, headingRef, textRef, ctaRef }} animated />
      </section>
    </div>
  );
}

/** The showroom photo with a light beam and lamp glow lined up with the ceiling spotlight. */
function ShowroomImage({ veil }: { veil: number }) {
  return (
    <CoverImage
      src="/images/showroom.webp"
      width={1920}
      height={1072}
      // the car is slightly right of centre: keep it centred on phones
      focusXMobile={0.53}
    >
      <div data-veil className="absolute inset-0 bg-black" style={{ opacity: veil }} />
      <div data-beam className="spot-beam" style={{ left: `${SPOT.x}%`, top: `${SPOT.y}%`, width: "34%", height: "62%" }} />
      <div data-lamp className="spot-lamp" style={{ left: `${SPOT.x}%`, top: `${SPOT.y}%` }} />
      <div className="grain absolute inset-0" />
    </CoverImage>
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
