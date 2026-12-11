"use client";

/**
 * A heading that types itself out when it scrolls into view.
 *
 * Used for the closing line of the landing page ("Let's build the next
 * scene."). The point is the invitation: the sentence being written in front of
 * the visitor reads as an opening move rather than a static sign-off — the last
 * thing before the contact details.
 *
 * How it behaves, and why:
 *
 *  - **Server renders the finished sentence.** The starting state is the plain
 *    heading, exactly as before. Only after mount, and only once we know we can
 *    animate, does the component hide it to type it. No JS, old browser, failed
 *    hydration — the line is simply there.
 *  - **Starts on visibility, not on load.** It sits at the bottom of a long
 *    page; typing on mount would finish minutes before anyone scrolled to it.
 *  - **Reserves its box up front.** The real text stays in the layout at
 *    `opacity: 0` and the typed copy is laid over it, so the contact block below
 *    never shifts (anti-CLS, same discipline as the work tiles).
 *  - **The invisible copy is the real one.** `opacity` keeps it in the
 *    accessibility tree and in text selection, so screen readers and copy-paste
 *    always get the whole sentence, mid-animation included. The typed overlay is
 *    decoration and marked `aria-hidden`.
 *  - **Ends clean.** When the last character lands the caret blinks briefly and
 *    the overlay is dropped entirely, leaving an ordinary heading at rest.
 *  - **`prefers-reduced-motion` → no typing at all**, no caret. The sentence is
 *    just there.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Heading } from "@/components/ui";

// `useLayoutEffect` would warn during SSR; on the server the effect never needs
// to run at all. Swapping it out keeps the hide-before-paint behaviour on the
// client without the console noise.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Base beat per character. Slow enough to read along with, not to wait on. */
const CHAR_MS = 52;
/** ± jitter, so no two keystrokes land on the same metronome tick. */
const JITTER_MS = 18;
/** A hand pauses between words. */
const SPACE_MS = 46;
/** Caret keeps blinking this long after the last character, then bows out. */
const HOLD_MS = 1500;

type Phase = "rest" | "waiting" | "typing";

export function TypedHeading({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  // "rest" = the plain, finished heading. That is what the server renders and
  // what a no-JS visitor keeps.
  const [phase, setPhase] = useState<Phase>("rest");
  const [count, setCount] = useState(0);
  const hostRef = useRef<HTMLSpanElement>(null);

  // Decide whether to animate at all, before the browser paints.
  useIsomorphicLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    setPhase("waiting");
  }, []);

  // Arm on visibility. Fires once — a sentence that retypes on every scroll-by
  // stops being a greeting and becomes a tic.
  useEffect(() => {
    if (phase !== "waiting") return;
    const host = hostRef.current;
    if (!host) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setPhase("typing");
      },
      { threshold: 0.4 },
    );
    io.observe(host);
    return () => io.disconnect();
  }, [phase]);

  // The typing itself: one timer per character, re-armed as it goes.
  useEffect(() => {
    if (phase !== "typing") return;

    if (count >= text.length) {
      const t = window.setTimeout(() => setPhase("rest"), HOLD_MS);
      return () => window.clearTimeout(t);
    }

    const isSpace = text[count] === " ";
    const delay =
      CHAR_MS +
      (isSpace ? SPACE_MS : 0) +
      (Math.random() * 2 - 1) * JITTER_MS;

    const t = window.setTimeout(() => setCount((n) => n + 1), delay);
    return () => window.clearTimeout(t);
  }, [phase, count, text]);

  const typing = phase === "typing";
  const hidden = phase !== "rest";

  // Keep the caret glued to the word being typed. Left to itself it is just
  // another inline box, so when the last word fills the line the caret alone
  // wraps to the next one and sits there orphaned. Splitting at the final space
  // and holding the tail together means the word and its caret move down as a
  // pair — the way a caret behaves in any real text field.
  const typed = text.slice(0, count);
  const split = typed.lastIndexOf(" ") + 1;
  const head = typed.slice(0, split);
  const tail = typed.slice(split);

  return (
    <Heading level={1} className={className}>
      <span ref={hostRef} className="relative inline-block">
        {/* The real sentence. Holds the box, the a11y tree and text selection —
            invisible while the overlay types, never removed. */}
        <span className={hidden ? "opacity-0" : undefined}>{text}</span>

        {hidden ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 select-none"
          >
            {head}
            <span className="whitespace-nowrap">
              {tail}
              {/* Solid while keys are landing, blinking once they stop — the way
                  a real caret behaves. */}
              <span
                className={`type-caret${typing && count < text.length ? "" : " type-caret--blink"}`}
              />
            </span>
          </span>
        ) : null}
      </span>
    </Heading>
  );
}
