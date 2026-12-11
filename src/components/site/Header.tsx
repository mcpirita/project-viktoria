"use client";

import { CATEGORY_LABELS, MENU, ALL } from "./categories";
import { Marquee } from "./Marquee";
import { SayHello } from "./SayHello";
import type { Category } from "@/lib/schema";

/**
 * Compact, centred masthead (redesign 2026-06-18, per Victoria).
 *
 * Two small stacked rows, everything centred — no duplicated name, no hero:
 *   1. NAME (centred) + curated menu chips (centred): the five sections she
 *      agreed — COMMERCIAL · COSTUME · SET & PROPS · MUSIC VIDEO · THEATRE.
 *   2. The clients marquee (running strip) directly beneath.
 * Then the work grid. The menu is a CLIENT island: chips drive the grid filter
 * in place (active lifted to `Showcase`), no route change. Sections with no
 * work yet still show — the grid renders a "coming soon" state for them.
 *
 * Mobile: chips degrade to a centred horizontal scroll strip; name stays on top.
 *
 * The masthead also carries the one persistent way to reach Victoria — the
 * `SayHello` pill (see that file for why it lives here and why it is outlined).
 */
export function Header({
  active,
  onSelect,
  marqueeItems,
}: {
  active: Category | typeof ALL;
  onSelect: (c: Category | typeof ALL) => void;
  marqueeItems: string[];
}) {
  return (
    <header className="sticky top-0 z-30 bg-(--color-paper)/90 backdrop-blur-md">
      <div className="relative mx-auto w-full max-w-(--container-site) px-(--spacing-gutter) md:px-(--spacing-gutter-lg)">
        {/* The pill is positioned, not laid out, so the name keeps the exact
            centre Victoria asked for. Anchored to the whole masthead block
            rather than to the name row: at 44px it is taller than that row and
            would hang out of the header. `right` is set explicitly because an
            absolute child resolves against the padding box, which would
            otherwise ignore the page gutter. */}
        <SayHello className="absolute right-(--spacing-gutter) top-1/2 hidden -translate-y-1/2 items-center sm:inline-flex md:right-(--spacing-gutter-lg)" />

        {/* Row 1 — centred name */}
        <div className="flex justify-center pt-3 pb-1.5">
          <a
            href="#top"
            className="inline-flex font-serif text-(length:--text-sm) uppercase tracking-(--tracking-wider) text-(--color-maroon-deep) transition-transform duration-100 ease-(--ease-press) active:scale-[0.98] sm:text-(length:--text-base)"
          >
            Viktoria Martjanova
          </a>
        </div>

        {/* Row 1 (cont.) — centred curated menu */}
        <div className="flex items-center gap-3 pb-2 sm:gap-2">
          <nav
            aria-label="Sections"
            className="-ml-(--spacing-gutter) flex min-w-0 flex-1 justify-start gap-1 overflow-x-auto pl-(--spacing-gutter) [mask-image:linear-gradient(to_right,#000_72%,transparent)] sm:-mr-(--spacing-gutter) sm:justify-center sm:pr-(--spacing-gutter) sm:[mask-image:none]"
          >
            <Chip
              label={ALL}
              selected={active === ALL}
              onClick={() => onSelect(ALL)}
            />
            {MENU.map((c) => (
              <Chip
                key={c}
                label={CATEGORY_LABELS[c]}
                selected={active === c}
                onClick={() => onSelect(c)}
              />
            ))}
          </nav>
          {/* Mobile home for the pill: only ~67px sit free beside the centred
              name at 390px, so here it holds the right edge and the chips get
              the rest. The strip bleeds off the LEFT gutter only — bleeding
              right would run the chips underneath the pill, which is
              transparent, and they showed straight through it. A mask fades the
              last chip out at that edge instead of guillotining it — and fades
              it early, because without a box around the mark the last chip
              otherwise runs right into the live dot and the two read as one
              run of text. */}
          <SayHello className="inline-flex sm:hidden" />
        </div>
      </div>

      <hr className="hairline hairline--ink" />

      {/* Row 2 — clients marquee */}
      <div className="mx-auto w-full max-w-(--container-site) px-(--spacing-gutter) py-2 md:px-(--spacing-gutter-lg)">
        <Marquee items={marqueeItems} />
      </div>

      <hr className="hairline hairline--ink" />
    </header>
  );
}

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex min-h-(--spacing-touch) shrink-0 items-center whitespace-nowrap rounded-(--radius-sm) px-3 font-serif text-(length:--text-xs) uppercase tracking-(--tracking-wide) transition-[color,background-color,scale] duration-150 ease-(--ease-press) active:scale-[0.96] ${
        selected
          ? "bg-(--color-maroon) text-(--color-paper)"
          : "text-(--color-maroon-soft) hover:bg-(--color-paper-deep) hover:text-(--color-maroon)"
      }`}
    >
      {label}
    </button>
  );
}
