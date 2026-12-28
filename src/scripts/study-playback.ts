// The visible countdown is also the clock, so hiding the page preserves its place.
export function studyPlayback(root: HTMLElement, duration: number, render: (index: number) => void) {
  const choices = root.querySelectorAll<HTMLButtonElement>('button[aria-pressed]');
  const toggle = root.querySelector<HTMLButtonElement>('[data-playback]')!;
  const meter = root.querySelector<HTMLElement>('[data-progress]')!;
  const counter = root.querySelector('[data-count]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let visible = false;
  let current = 0;
  const clock = meter.animate([{ transform:'scaleX(0)' }, { transform:'scaleX(1)' }], {
    duration, fill:'both'
  });

  function sync() {
    toggle.textContent = paused ? 'Play' : 'Pause';
    if (visible && !paused && !document.hidden) clock.play();
    else clock.pause();
  }

  function select(index: number) {
    current = index;
    choices.forEach((choice,i) => choice.setAttribute('aria-pressed',String(i === index)));
    if (counter) counter.textContent = [index+1, choices.length].map(n => String(n).padStart(2,'0')).join(' / ');
    render(index);
    clock.currentTime = 0;
    sync();
  }

  clock.onfinish = () => select((current+1) % choices.length);
  choices.forEach((choice,i) => choice.onclick = () => select(i));
  toggle.onclick = () => { paused = !paused; sync(); };
  reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .25;
    sync();
  }, { threshold:.25 }).observe(root);
  select(0);
}
