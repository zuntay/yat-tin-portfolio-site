import { smoothScrollProgress } from './scroll-appearance';

export const homeTransition = { exit: 1400, glide: 1250, clear: 350 } as const;
export const homeTransitionDuration = homeTransition.exit + homeTransition.glide;

/** Finish the thumbnail exit and clear text before scrolling starts. */
export function galleryHandoffAt(elapsed: number, clearAt: number | null) {
  const ease = (value: number) => smoothScrollProgress(Math.max(0, Math.min(1, value)));
  const flight = clearAt === null ? 0 : ease((elapsed - Math.max(clearAt, homeTransition.exit)) / homeTransition.glide);
  const exit = ease(elapsed / homeTransition.exit);
  return { exit, flight, complete: exit === 1 && flight === 1 };
}

/** Speed up an existing release without restarting it or jumping its appearance. */
export function handoffClearRate(endTime: number, currentTime: number) {
  return Math.max(1, (endTime - currentTime) / homeTransition.clear);
}

/** Reverse the same two stages on the return to the statement. */
export function homeTransitionAt(elapsed: number, direction: 'hero' | 'gallery') {
  const time = direction === 'gallery' ? elapsed : homeTransitionDuration - elapsed;
  const ease = (value: number) => smoothScrollProgress(Math.max(0, Math.min(1, value)));
  return {
    exit: ease(time / homeTransition.exit),
    flight: ease((time - homeTransition.exit) / homeTransition.glide),
    complete: elapsed >= homeTransitionDuration,
  };
}
