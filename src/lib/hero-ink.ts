/** Match editable phrases without changing the semantic hero markup or wrapping. */
export function inkRanges(text: string, phrases: readonly string[]): [number, number][] {
  const ranges: [number, number][] = [];
  for (const phrase of phrases) {
    if (!phrase) continue;
    let from = 0, index: number;
    while ((index = text.indexOf(phrase, from)) !== -1) {
      ranges.push([index, index + phrase.length]);
      from = index + phrase.length;
    }
  }
  return ranges;
}
export const inInkRange = (index: number, ranges: readonly [number, number][]) =>
  ranges.some(([start, end]) => index >= start && index < end);

/** Shared final-state markup for no-WebGL, keyboard focus and the rendered text. */
export function inkSegments(text: string, retention: {always: string[]; afterDust: string[]}) {
  const always = inkRanges(text, retention.always);
  const retained = inkRanges(text, [...retention.always, ...retention.afterDust]);
  const cuts = [...new Set([0, text.length, ...retained.flat()])].sort((a,b)=>a-b);
  return cuts.slice(0,-1).map((start,i)=>({text:text.slice(start,cuts[i+1]),retained:inInkRange(start,retained),always:inInkRange(start,always)}));
}

/** Distance is measured to the nearest line fragment, not a multi-line bounding box. */
export function keywordPull(dx: number, dy: number, radius: number, limit: number) {
  const distance=Math.hypot(dx,dy);
  const strength=Math.max(0,1-distance/Math.max(1,radius));
  const amount=strength*strength*(3-2*strength);
  const length=Math.max(1,distance);
  return {strength:amount,x:dx/length*Math.min(limit,distance)*amount,y:dy/length*Math.min(limit,distance)*amount};
}

export const keywordMotionAllowed = (mode: string, reduced: boolean) => mode === 'enabled' || (mode !== 'off' && !reduced);
export const keywordScrollProgress = (elapsed: number, duration: number) => {
  const p=Math.max(0,Math.min(elapsed/Math.max(1,duration),1));
  return p*p*(3-2*p);
};

/** Smooth irregular drift; deterministic, bounded and free from per-frame random jumps. */
export function keywordDrift(time: number, seed: number, amplitude: number) {
  return {x:amplitude*.7*(Math.sin(time*.73+seed*1.7)*.65+Math.sin(time*1.31+seed*2.9)*.35),
    y:amplitude*.7*(Math.cos(time*.61+seed*2.1)*.65+Math.sin(time*1.07+seed*3.7)*.35)};
}

export function nearestKeywordIndices(distances: readonly number[], count: number) {
 return new Set(distances.map((distance,index)=>({distance,index})).filter(p=>Number.isFinite(p.distance)).sort((a,b)=>a.distance-b.distance).slice(0,Math.max(0,count)).map(p=>p.index));
}
