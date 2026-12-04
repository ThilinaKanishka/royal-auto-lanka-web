import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

type Props = {
  src: string;
  /** Intrinsic size of the image file */
  width: number;
  height: number;
  /** Horizontal crop position 0–1 (like object-position), desktop and phones/tablets (< 1024px) */
  focusX?: number;
  focusXMobile?: number;
  /** Vertical crop position 0–1 */
  focusY?: number;
  priority?: boolean;
  imageClassName?: string;
  /** Overlays positioned in IMAGE percentages, e.g. left: 41.5% / top: 47% */
  children?: ReactNode;
};

/**
 * Like an <img> with object-fit: cover, but the image is placed in a box that has
 * exactly the image's rendered size and position. Anything inside `children` is
 * positioned in percentages of the image itself, so overlays (headlight glow,
 * spotlight beam…) stay on the right spot on every screen size, and follow any
 * transform (zoom) applied to a parent. Pure CSS: see `.cover-box` in globals.css.
 */
export default function CoverImage({
  src,
  width,
  height,
  focusX = 0.5,
  focusXMobile = focusX,
  focusY = 0.5,
  priority = false,
  imageClassName = "",
  children,
}: Props) {
  const ratio = width / height;
  const style = {
    "--ar": ratio,
    "--fx-lg": focusX,
    "--fx-sm": focusXMobile,
    "--fy": focusY,
  } as CSSProperties;

  return (
    <div className="cover-stage" aria-hidden>
      <div className="cover-box" style={style}>
        <Image
          src={src}
          alt=""
          fill
          priority={priority}
          quality={85}
          // On screens narrower than the image ratio, the image is wider than the viewport
          sizes={`(max-aspect-ratio: ${width}/${height}) ${Math.ceil(ratio * 100)}vh, 100vw`}
          className={imageClassName}
        />
        {children}
      </div>
    </div>
  );
}
