/** Keep interaction timings in one place so later motion changes stay deliberate. */
export const flowerMotion = {
  entranceDuration: 3600,
  revealDuration: 720,
  navigationDelay: 420,
  scrollDegreesPerPixel: 0.5,
  spinDegrees: 1080,
  peakDegreesPerSecond: 1200,
} as const;

export function normalizePath(path: string): string {
  const pathname = path.split(/[?#]/)[0] || '/';
  return pathname === '/' ? '/' : `/${pathname.replace(/^\/+|\/+$/g, '')}/`;
}

/** Randomness is injectable for deterministic verification. Never return this page. */
export function chooseDestination(
  destinations: readonly string[],
  currentPath: string,
  randomValue = Math.random(),
): string | null {
  const current = normalizePath(currentPath);
  const choices = [...new Set(destinations.map(normalizePath))].filter((path) => path !== current);
  if (!choices.length) return null;
  const safeRandom = Number.isFinite(randomValue) ? Math.max(0, Math.min(randomValue, 0.999999)) : 0;
  return choices[Math.floor(safeRandom * choices.length)];
}

/** Integrated speed ramps keep rotation continuous through the fade-in and fade-out. */
export function rampedSpinProgress(elapsed: number, duration: number, fade: number): number {
  const t=Math.max(0,Math.min(elapsed,duration)), ramp=Math.min(fade,duration/2);
  if(ramp<=0)return t/duration;
  const area=t<ramp?t*t/(2*ramp):t>duration-ramp?duration-ramp-(duration-t)**2/(2*ramp):t-ramp/2;
  return area/(duration-ramp);
}

/** Automatic spins share a peak speed; their duration determines the number of turns. */
export function spinAngle(elapsed: number, duration: number, speedRamp?: number): number {
  const progress = Math.max(0, Math.min(elapsed / duration, 1));
  const peak = flowerMotion.peakDegreesPerSecond / 1000;
  if (speedRamp !== undefined) {
    const ramp = Math.max(0, Math.min(speedRamp, duration / 2));
    return rampedSpinProgress(elapsed, duration, ramp) * peak * (duration - ramp);
  }
  return (1 - (1 - progress) ** 4) * peak * duration / 4;
}
