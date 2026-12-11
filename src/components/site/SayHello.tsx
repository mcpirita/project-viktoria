/**
 * The contact affordance in the masthead.
 *
 * A casting director or producer decides to write somewhere in the middle of
 * scrolling the work, not at the top and not at the bottom. Because it rides
 * the sticky header, this is reachable from the first pixel AND from every point
 * of the page — which is the real fix for "I have to scroll all the way down to
 * find how to reach her".
 *
 * **No box.** It started as an outlined pill and that was wrong twice over: the
 * masthead already carries one rectangle (the filled active filter chip), so a
 * second bordered rectangle beside it read as a second selected filter; and a
 * bordered button is UI chrome on a page whose whole language is paper, type and
 * hairline rules. So the box is gone and the mark is now made of the two things
 * this site already speaks — a hairline under the words, and the live dot.
 *
 * The dot is the attention, not decoration: it signals "she's around, write to
 * her". That is the only reason this element gets ambient motion at all.
 *
 * **It arrives.** The words rise 4px into place and the hairline then draws
 * itself left to right, once, shortly after load. That gesture is not a new
 * trick — it is exactly what `.link-editorial` already does on hover, so the
 * button announces itself in the site's own handwriting. Both animations
 * declare only a `from` state, so their resting values come from the normal
 * cascade: nothing is pinned by `animation-fill-mode`, and the hover thickening
 * of the rule keeps working afterwards.
 *
 * Rendered twice by `Header`, because the two widths want different homes:
 * on sm+ it sits at the right edge of the masthead (the name stays exactly
 * centred, per Victoria's masthead), and on mobile — where only ~67px are free
 * beside the name — it is pinned to the right of the filter strip, with the
 * chips scrolling underneath it.
 *
 * Note: this deliberately sets no `display` utility of its own. The caller does,
 * because both call sites need to toggle it per breakpoint, and two competing
 * display classes would be resolved by stylesheet order rather than by the one
 * the caller passed.
 */
export function SayHello({ className = "" }: { className?: string }) {
  return (
    <a
      href="#contact"
      className={`say-hello group min-h-(--spacing-touch) shrink-0 items-center gap-2 font-serif text-(length:--text-xs) uppercase tracking-(--tracking-wide) text-(--color-maroon) transition-[color,scale] duration-150 ease-(--ease-press) hover:text-(--color-maroon-deep) active:scale-[0.96] ${className}`}
    >
      <span aria-hidden className="say-hello__dot size-1.5 shrink-0 rounded-full bg-(--color-maroon)" />
      {/* The rule lives on the label, not on the link: the link is 44px tall for
          the tap target, and a border there would float far below the words. */}
      <span className="say-hello__label">Say hello</span>
    </a>
  );
}
