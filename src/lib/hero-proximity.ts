/** Shared limits for motion and its precomputed influence map. */
export const heroMotion = {
  drift: 3.2,
  driftExtent: 3.2 * .7,
  pullX: 10,
  pullY: 28,
  pullYRatio: .48,
  proximityScale: .12,
  hoverScale: 1.14,
  padding: 4,
  feather: 24,
} as const;

export type InkBounds = { left: number; right: number; top: number; bottom: number };
export type GlyphBounds = InkBounds & { word: number };
export type EffectGroup = { letters: number[]; influencers: number[] };

export function overlaps(a: InkBounds, b: InkBounds) {
  return a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
}

/** Includes every possible pull, drift, enlargement and feather position. */
export function influenceEnvelope(anchor: InkBounds): InkBounds {
  const growth = ((1 + heroMotion.proximityScale) * heroMotion.hoverScale - 1) / 2;
  const x = heroMotion.pullX + heroMotion.driftExtent + (anchor.right - anchor.left) * growth + heroMotion.padding + heroMotion.feather;
  const y = Math.min(heroMotion.pullY, (anchor.bottom - anchor.top) * heroMotion.pullYRatio) + heroMotion.driftExtent + (anchor.bottom - anchor.top) * growth + heroMotion.padding + heroMotion.feather;
  return { left: anchor.left - x, right: anchor.right + x, top: anchor.top - y, bottom: anchor.bottom + y };
}

/** Here horizontal distance is always zero, even at the opposite pull limit. */
function alwaysInsideHorizontally(letter: InkBounds, anchor: InkBounds) {
  const travel = heroMotion.pullX + heroMotion.driftExtent - heroMotion.padding;
  return letter.left >= anchor.left + travel && letter.right <= anchor.right - travel;
}

export function planEffectGroups(letters: readonly GlyphBounds[], anchors: readonly InkBounds[]): EffectGroup[] {
  const envelopes = anchors.map(influenceEnvelope);
  const groups: EffectGroup[] = [];
  let previousKey = '';
  letters.forEach((letter, index) => {
    const influencers = envelopes.flatMap((envelope, i) => overlaps(letter, envelope) ? [i] : []);
    const shared = influencers.length > 0 && influencers.every(i => alwaysInsideHorizontally(letter, anchors[i]));
    // Only combine adjacent letters in the same unbreakable word and ink row.
    // Border letters stay separate so the spatial feather never becomes a box.
    const key = shared ? `${letter.word}|${letter.top.toFixed(2)}|${letter.bottom.toFixed(2)}|${influencers.join(',')}` : '';
    if (key && key === previousKey) groups.at(-1)!.letters.push(index);
    else groups.push({ letters: [index], influencers });
    previousKey = key;
  });
  return groups;
}

export function proximityStrength(letter: InkBounds, field: InkBounds) {
  const dx = Math.max(0, field.left - letter.right, letter.left - field.right);
  const dy = Math.max(0, field.top - letter.bottom, letter.top - field.bottom);
  const p = Math.max(0, 1 - Math.hypot(dx, dy) / heroMotion.feather);
  return p * p * (3 - 2 * p);
}
