import { Fragment } from "react";

/**
 * Splits a heading into words (by spaces) so each word can be animated.
 * Splitting only on spaces keeps Sinhala and Tamil letters joined correctly.
 */
export default function SplitWords({ text, wordClassName = "" }: { text: string; wordClassName?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span data-word className={`inline-block will-change-transform ${wordClassName}`}>
            {word}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}
