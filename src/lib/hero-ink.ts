/** Distance is measured to the nearest line fragment, not a multi-line bounding box. */
export function keywordPull(dx: number, dy: number, radius: number, limit: number) {
  const distance = Math.hypot(dx, dy);
  const strength = Math.max(0, 1 - distance / Math.max(1, radius));
  const amount = strength * strength * (3 - 2 * strength);
  const length = Math.max(1, distance);
  return {
    strength: amount,
    x: (dx / length) * Math.min(limit, distance) * amount,
    y: (dy / length) * Math.min(limit, distance) * amount,
  };
}

/** Smooth irregular drift; deterministic, bounded and free from per-frame random jumps. */
export function keywordDrift(time: number, seed: number, amplitude: number) {
  return {
    x:
      amplitude *
      0.7 *
      (Math.sin(time * 0.73 + seed * 1.7) * 0.65 + Math.sin(time * 1.31 + seed * 2.9) * 0.35),
    y:
      amplitude *
      0.7 *
      (Math.cos(time * 0.61 + seed * 2.1) * 0.65 + Math.sin(time * 1.07 + seed * 3.7) * 0.35),
  };
}

export function nearestKeywordIndices(distances: readonly number[], count: number) {
  return new Set(
    distances
      .map((distance, index) => ({ distance, index }))
      .filter((p) => Number.isFinite(p.distance))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, Math.max(0, count))
      .map((p) => p.index),
  );
}
