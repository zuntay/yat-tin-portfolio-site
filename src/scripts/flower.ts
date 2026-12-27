import { chooseDestination, flowerMotion, normalizePath, spinAngle } from '../lib/motion';

const button = document.querySelector<HTMLButtonElement>('[data-flower]');

if (button) {
  const petals = [...button.querySelectorAll<HTMLElement>('[data-petal]')];
  const destinations: string[] = JSON.parse(button.dataset.destinations || '[]');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionMode = button.dataset.motion || 'system';
  const canAnimate = () => motionMode === 'enabled' || (motionMode !== 'off' && !motionPreference.matches);
  let rotation = 0;
  let deckRotation = 0;
  let frame: number | null = null;
  let navigationTimer: ReturnType<typeof setTimeout> | null = null;
  let spin: { start: number; from: number; duration: number } | null = null;
  const tracks = new Map<string, { start: number; duration: number; speedRamp?: number; angle: number }>();
  let reveal: Animation | null = null;
  const main = document.querySelector<HTMLElement>('main');

  const clearNavigation = () => {
    if (navigationTimer !== null) window.clearTimeout(navigationTimer);
    navigationTimer = null;
  };

  const render = () => {
    const scrollRotation = canAnimate() ? window.scrollY * flowerMotion.scrollDegreesPerPixel : 0;
    petals.forEach((petal) => {
      petal.style.transform = `rotate(${(rotation + deckRotation + scrollRotation).toFixed(2)}deg)`;
    });
  };

  const tick = (now: number) => {
    frame = null;
    if (spin && canAnimate()) {
      const progress = Math.min((now - spin.start) / spin.duration, 1);
      rotation = spin.from + spinAngle(now - spin.start, spin.duration);
      if (progress === 1) spin = null;
    }
    for (const [id, track] of tracks) {
      const progress = Math.max(0, Math.min((now - track.start) / track.duration, 1));
      const angle = spinAngle(now - track.start, track.duration, track.speedRamp);
      rotation += angle - track.angle;
      track.angle = angle;
      if (progress === 1) tracks.delete(id);
    }
    render();
    if (spin || tracks.size) frame = window.requestAnimationFrame(tick);
  };

  const requestFrame = () => {
    if (frame === null) frame = window.requestAnimationFrame(tick);
  };

  const startSpin = (duration: number = flowerMotion.entranceDuration) => {
    if (!canAnimate()) return;
    spin = { start: performance.now(), from: rotation, duration };
    requestFrame();
  };

  const reset = () => {
    clearNavigation();
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    spin = null;
    tracks.clear();
    rotation = 0;
    deckRotation = 0;
    reveal?.cancel();
    reveal = null;
    document.documentElement.classList.remove('project-entry-pending');
    render();
  };

  button.disabled = !chooseDestination(destinations, window.location.pathname, 0);
  button.addEventListener('click', () => {
    const destination = chooseDestination(destinations, window.location.pathname);
    if (!destination) return;
    clearNavigation();
    startSpin();
    if (!canAnimate()) {
      window.location.assign(destination);
      return;
    }
    navigationTimer = window.setTimeout(() => {
      navigationTimer = null;
      window.location.assign(destination);
    }, flowerMotion.navigationDelay);
  });

  window.addEventListener('home:deck-scroll', (event) => {
    if (!canAnimate()) return;
    deckRotation =
      (deckRotation + (event as CustomEvent<number>).detail * flowerMotion.scrollDegreesPerPixel) % 360;
    requestFrame();
  });

  window.addEventListener(
    'scroll',
    () => {
      if (canAnimate()) requestFrame();
    },
    { passive: true },
  );

  // A BFCache restore must not revive a previously queued random navigation.
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) reset();
  });
  motionPreference.addEventListener('change', reset);

  window.addEventListener('flower:spin', (event) => {
    const detail = (
      event as CustomEvent<{ duration: number; id?: string; startTime?: number; speedRamp?: number }>
    ).detail;
    if (detail.id && canAnimate()) {
      tracks.set(detail.id, {
        start: detail.startTime ?? performance.now(),
        duration: detail.duration,
        speedRamp: detail.speedRamp,
        angle: 0,
      });
      requestFrame();
    } else startSpin(detail.duration);
  });
  render();
  if (document.body.dataset.project === 'true' || normalizePath(location.pathname).startsWith('/projects/')) {
    startSpin();
    if (canAnimate() && main) {
      reveal = main.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: flowerMotion.revealDuration,
        easing: 'ease-out',
        fill: 'backwards',
      });
      // Focus must never be trapped behind an invisible page during the reveal.
      main.addEventListener('focusin', () => reveal?.cancel(), { once: true });
    }
  }
  document.documentElement.classList.remove('project-entry-pending');
}
