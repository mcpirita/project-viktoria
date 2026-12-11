"use client";

/**
 * On-brand custom cursor (desktop only).
 *
 * A small filled maroon dot tracks the pointer 1:1, while a larger hollow ring
 * trails behind with eased smoothing — the classic editorial-portfolio cursor.
 * Over interactive elements (links, buttons, work tiles) the ring grows and the
 * dot fades, signalling "clickable" in the site's own palette; on pointer-down
 * the ring dips toward the point, so every press is acknowledged at the instant
 * the button goes down rather than on the click.
 *
 * Guards:
 *  - Renders nothing on touch / coarse-pointer devices (no cursor to style).
 *  - Honours `prefers-reduced-motion`: drops the trailing animation (the ring
 *    snaps to the pointer instead of easing) so it never adds motion.
 *  - Hides the native cursor only while this is active (see globals.css
 *    `.has-custom-cursor`), so non-JS / unsupported environments keep the OS
 *    cursor untouched.
 *
 * Pure transform animation on a fixed, pointer-events-none layer → cheap, no
 * layout cost, no interference with clicks.
 */

import { useEffect, useRef } from "react";

// Elements that should trigger the "grow" state when hovered.
const INTERACTIVE = "a, button, [role='button'], summary, label, input, textarea, select";

// Trail smoothing, as a time constant in ms — NOT a per-frame fraction. See the
// note in `render`; this is what makes the cursor refresh-rate independent.
const TAU = 84;
// 2rem base ring → 3.25rem over a clickable; a press dips it toward the point.
const RING_GROW = 1.625;
const RING_PRESS = 0.82;

export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only meaningful on devices with a fine pointer (mouse/trackpad).
    const fine = window.matchMedia("(pointer: fine)");
    if (!fine.matches) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    // Mark the document so globals.css can hide the native cursor.
    document.documentElement.classList.add("has-custom-cursor");

    // Target = real pointer position; ring position eases toward it each frame.
    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let rx = tx;
    let ry = ty;
    let visible = false;
    let raf = 0;
    let last = performance.now();

    // Ring scale is driven here, not by a CSS width/height transition: size
    // changes on a fixed layer would re-layout every frame, while `scale` rides
    // the compositor along with the translate we already write.
    let scale = 1;
    let grown = false;
    let pressed = false;

    const render = (now: number) => {
      // Frame delta, clamped so a stalled tab doesn't teleport the ring's easing
      // (the exponential already handles a long gap; the clamp keeps it honest).
      const dt = Math.min(now - last, 64);
      last = now;

      // Time-based smoothing. The old fixed step (0.18 per frame) meant the ring
      // caught up twice as fast on a 120 Hz display as on 60 Hz — the same code
      // felt like two different cursors. TAU is a duration, so the trail now
      // looks identical at any refresh rate. 84ms ≈ the old 60 Hz feel.
      const k = reduce ? 1 : 1 - Math.exp(-dt / TAU);
      rx += (tx - rx) * k;
      ry += (ty - ry) * k;

      // Grow over clickables; dip on press. Both ease through the same filter,
      // so a press mid-grow blends instead of jumping.
      const target = (grown ? RING_GROW : 1) * (pressed ? RING_PRESS : 1);
      scale += (target - scale) * k;

      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale.toFixed(4)})`;
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        ring.style.opacity = "1";
        dot.style.opacity = "1";
      }
    };

    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      grown = Boolean(target?.closest?.(INTERACTIVE));
      // Class only carries the colour shift now — the size lives in `scale`.
      ring.classList.toggle("cursor-ring--grow", grown);
      dot.classList.toggle("cursor-dot--hidden", grown);
    };

    // Press feedback belongs on pointer-DOWN, not on the click: the cursor is
    // the one element that acknowledges every press on the page, so it has to
    // answer at the instant the button goes down.
    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };

    const onLeave = () => {
      ring.style.opacity = "0";
      dot.style.opacity = "0";
      visible = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ringRef} aria-hidden className="cursor-ring" />
      <div ref={dotRef} aria-hidden className="cursor-dot" />
    </>
  );
}
