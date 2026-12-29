import { pilePreview } from './pile-preview';
import { floatingCategories } from './floating-categories';

const work = document.querySelector<HTMLElement>('#work')!;
const cards = [...work.querySelectorAll<HTMLElement>('[data-project-card]')];
const filters = [...work.querySelectorAll<HTMLAnchorElement>('.category-filters [data-filter]')];
const facets = work.querySelector<HTMLElement>('[data-deck-facets]')!;
const controls = work.querySelector<HTMLElement>('.deck-controls')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const refreshFloat = floatingCategories(facets, reduced);
let locked = '';
let sequence = cards;
let index = 0;
let active = false;

function matches(card: HTMLElement, key: string) {
  return (
    !key ||
    (key === 'awarded'
      ? card.dataset.recognised === 'true'
      : card.dataset.categories?.split(' ').includes(key))
  );
}

// Keep a noninteractive sizing copy in the original flex row. Its text can
// still wrap when the viewport or font size changes while the option is away.
const origins = filters.map((link) => {
  const slot = document.createElement('a');
  slot.className = 'category-slot';
  slot.setAttribute('aria-hidden', 'true');
  slot.inert = true;
  slot.hidden = true;
  const label = document.createElement('span');
  label.className = 'filter-label';
  label.textContent = link.textContent;
  slot.append(label);
  link.before(slot);
  return slot;
});
const flights = new Map<HTMLElement, Animation>();

function arrangeCategories(current?: HTMLElement) {
  const focused = document.activeElement;
  const before = filters.map((link) => link.getBoundingClientRect());
  filters.forEach((link, i) => {
    const key = link.dataset.filter!;
    if (key === locked) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
    const floating = active && (key === locked || Boolean(key && current && matches(current, key)));
    origins[i].hidden = !floating;
    if (floating && link.parentElement !== facets) {
      const following = filters.slice(i + 1).find((other) => other.parentElement === facets);
      facets.insertBefore(link, following ?? null);
    } else if (!floating && link.parentElement === facets) {
      link.style.removeProperty('transform');
      origins[i].after(link);
    }
    flights.get(link)?.cancel();
  });
  if (
    focused instanceof HTMLAnchorElement &&
    filters.includes(focused) &&
    focused !== document.activeElement
  ) {
    focused.focus({ preventScroll: true });
  }
  refreshFloat();
  if (!active || reduced.matches) return;
  const after = filters.map((link) => link.getBoundingClientRect());
  filters.forEach((link, i) => {
    const dx = before[i].left - after[i].left;
    const dy = before[i].top - after[i].top;
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    flights.set(
      link,
      link.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }], {
        duration: 540,
        easing: 'cubic-bezier(.2,.7,.2,1)',
      }),
    );
  });
}

const board = work.querySelector<HTMLElement>('[data-home-grid]')!;
const referenceCard = cards.find((card) => card.id === 'project-touch-of-time') ?? cards[0];
function spacePile() {
  const height = board.clientHeight;
  const current = sequence[index];
  if (!current || !height) return;

  // Leave room for the blurred edge and for a visible strip of the lower cards.
  // The bottom row spans both the floating labels and the card board.
  // On phones those regions share a left edge.
  const pileStart = facets.getBoundingClientRect().left - board.getBoundingClientRect().left;
  board.style.setProperty('--pile-start', Math.min(0, pileStart) + 'px');
  const gap = Math.max(56, Math.min(90, height * 0.12));
  const peek = Math.min(72, height * 0.14);
  const referenceHeight = referenceCard.offsetHeight;
  const referenceScale = Math.min(1, Math.max(0.1, (height - gap - peek - 8) / referenceHeight));
  const referenceHalf = (referenceHeight * referenceScale) / 2;
  const referenceCenter = Math.max(
    referenceHalf + 4,
    Math.min(height * 0.36, height - gap - peek - referenceHalf),
  );
  const baseline = referenceCenter + referenceHalf;
  const scale = Math.min(1, (baseline - 4) / current.offsetHeight);
  const half = (current.offsetHeight * scale) / 2;
  const center = Math.min(baseline - half, Math.max(half + 4, height * 0.36));
  board.style.setProperty('--deck-fit', String(scale));
  board.style.setProperty('--current-center', center + 'px');
  board.style.setProperty('--counter-baseline', baseline + 'px');
  board.style.setProperty('--pile-limit', baseline + gap + 'px');
  const boardLeft = board.getBoundingClientRect().left;
  const viewportEdge = document.documentElement.clientWidth - boardLeft;
  const activeRight =
    (board.clientWidth * parseFloat(getComputedStyle(board).getPropertyValue('--active-x'))) / 100 +
    (current.offsetWidth * scale) / 2;
  const activeLeft = activeRight - current.offsetWidth * scale;
  facets.style.setProperty('--float-width', Math.max(0, activeLeft - pileStart - 16) + 'px');
  const gutter = Math.min(112, board.clientWidth * 0.105);
  cards.forEach((card) => {
    const lower = card.dataset.place === 'lower';
    if (!lower && card.dataset.place !== 'next') return;
    const angle = (Math.abs(parseFloat(card.style.getPropertyValue('--angle'))) * Math.PI) / 180;
    const projectedWidth = card.offsetWidth * Math.cos(angle) + card.offsetHeight * Math.sin(angle);
    if (!lower) {
      const sway = parseFloat(card.style.getPropertyValue('--sway'));
      const room = viewportEdge - activeRight - gutter - 2 * sway - 12;
      const pileScale = Math.min(0.57, Math.max(0.1, room / (projectedWidth * scale)));
      card.style.setProperty('--pile-scale', String(pileScale));
      const radius = (projectedWidth * scale * pileScale) / 2;
      const near = activeRight + gutter + radius + sway;
      // Leave most of the outermost card inside the window so it can be selected.
      const far = viewportEdge - radius * 0.25;
      const spread = Number(card.style.getPropertyValue('--next-spread'));
      card.style.setProperty('--next-center', near + Math.max(0, far - near) * spread + 'px');
    }
    const pileScale = Number(card.style.getPropertyValue('--pile-scale'));
    const rotatedHalf =
      ((card.offsetHeight * Math.cos(angle) + card.offsetWidth * Math.sin(angle)) * scale * pileScale) / 2;
    if (!lower) {
      card.style.setProperty('--next-top-inset', rotatedHalf + 8 + 'px');
      return;
    }
    card.style.setProperty('--pile-inset', (projectedWidth * scale * pileScale) / 2 + 8 + 'px');
    const drop = card.hasAttribute('data-filtered-out') ? card.offsetHeight * 0.15 * scale * pileScale : 0;
    card.style.setProperty('--pile-drop', drop + 'px');
    card.style.setProperty('--pile-extent', rotatedHalf - drop + 'px');
  });
}
const sizes = new ResizeObserver(spacePile);
sizes.observe(board);
sizes.observe(facets);
cards.forEach((card) => sizes.observe(card));

// Positions are relative to the board. Keep the next card on top of the loose fan.
const upcomingFan = [
  { spread: 0.04, y: 37, tilt: -7 },
  { spread: 0.69, y: 27, tilt: 12 },
  { spread: 0.38, y: 49, tilt: 6 },
  { spread: 0.19, y: 22, tilt: -14 },
  { spread: 1, y: 40, tilt: 16 },
  { spread: 0.88, y: 54, tilt: -10 },
];

const updatePreview = pilePreview(cards, (card) => {
  if (!active) return;
  if (!sequence.includes(card)) {
    locked = '';
    sequence = cards;
  }
  index = sequence.indexOf(card);
  render();
  remember();
});

function render() {
  const current = sequence[index];
  const lower = [...sequence.slice(0, index), ...cards.filter((card) => !sequence.includes(card))];
  cards.forEach((card) => {
    const position = sequence.indexOf(card);
    const depth = position - index - 1;
    const slot = lower.indexOf(card);
    card.dataset.place = card === current ? 'current' : depth >= 0 ? 'next' : 'lower';
    card.toggleAttribute('data-filtered-out', position < 0);
    const fan = upcomingFan[Math.max(0, depth) % upcomingFan.length];
    if (depth >= 0) {
      card.style.setProperty('--next-spread', String(fan.spread));
      card.style.setProperty('--next-y', fan.y + '%');
    }
    if (slot >= 0) card.style.setProperty('--pile-scale', position < 0 ? '.62' : '.70');
    card.style.setProperty('--stagger', [0, -28, 12, -10, -36, 5][Math.max(0, slot) % 6] + 'px');
    card.style.setProperty('--spread', String(lower.length > 1 ? slot / (lower.length - 1) : 0.5));
    card.style.setProperty('--angle', (slot >= 0 ? [-12, 7, -5, 13, -8, 3][slot % 6] : fan.tilt) + 'deg');
    card.style.setProperty('--sway', 12 / (1 + 2 * Math.max(0, depth)) + 'px');
    card.style.zIndex = String(card === current ? 25 : slot >= 0 ? 30 + slot : 20 - depth);
    card.querySelector<HTMLAnchorElement>('.project-cover')!.tabIndex = card === current ? 0 : -1;
    card.querySelector<HTMLAnchorElement>('h3 a')!.tabIndex = card === current ? 0 : -1;
  });
  updatePreview(current);
  arrangeCategories(current);
  spacePile();
  const counter = sequence.length ? index + 1 + ' / ' + sequence.length : '0 / 0';
  controls.querySelector('output')!.textContent = counter;
  work.querySelector('[data-result-count]')!.textContent = current
    ? current.querySelector('h3')!.textContent + ', project ' + counter
    : 'No matching projects';
  work.querySelector<HTMLElement>('[data-filter-empty]')!.hidden = !!current;
}

function select(key: string, restore = false) {
  const previous = sequence[index];
  locked = filters.some((link) => link.dataset.filter === key) ? key : '';
  sequence = cards.filter((card) => matches(card, locked));
  const preferred = restore ? cards.find((card) => card.id === history.state?.deckCard) : previous;
  index = preferred ? Math.max(0, sequence.indexOf(preferred)) : 0;
  render();
}

function remember() {
  const url = new URL(location.href);
  url.hash = 'work';
  if (locked) url.searchParams.set('category', locked);
  else url.searchParams.delete('category');
  history.replaceState({ ...history.state, deckCard: sequence[index]?.id }, '', url);
}

function move(direction: number) {
  const next = Math.min(sequence.length - 1, Math.max(0, index + direction));
  const distance = next === index ? 9 : 5;
  if (!reduced.matches)
    work
      .querySelectorAll<HTMLElement>(
        '.filter-sidebar, .deck-facets, [data-place="next"], [data-place="lower"], [data-place="current"]',
      )
      .forEach((item) => {
        item.animate(
          [
            { translate: '0 0' },
            { translate: '0 ' + -direction * distance + 'px', offset: 0.32 },
            { translate: '0 0' },
          ],
          { duration: 300, easing: 'ease-out' },
        );
      });
  if (next < 0 || next === index) return;
  index = next;
  render();
  remember();
}

const initialCategory = new URLSearchParams(location.search).get('category') ?? '';
select(initialCategory === 'ux-research' ? 'ux-ui' : initialCategory, true);
work.dataset.deckReady = '';
controls.hidden = facets.hidden = false;
window.addEventListener('home:deck-enter', () => {
  active = true;
  arrangeCategories(sequence[index]);
  remember();
});
document.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest<HTMLElement>(
    '[data-home-keyword], [data-filter], [data-step]',
  );
  if (!link) return;
  event.preventDefault();
  if (link.dataset.step) {
    move(Number(link.dataset.step));
    return;
  }
  const key = link.dataset.homeKeyword ?? link.dataset.filter ?? '';
  select(key === locked ? '' : key);
  if (active) {
    remember();
  } else window.dispatchEvent(new CustomEvent('home:category-selected', { detail: key }));
});

let delta = 0;
let used = false;
let wheelTimer = 0;
let previousWheel = 0;
let lastStep = 0;
window.addEventListener(
  'wheel',
  (event) => {
    if (!active || event.ctrlKey) return;
    const axis = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const amount = axis * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (!amount) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent('home:deck-scroll', { detail: amount }));
    clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => {
      delta = 0;
      used = false;
      previousWheel = 0;
    }, 130);
    const reversed = previousWheel * amount < 0;
    const renewed =
      performance.now() - lastStep > 220 && Math.abs(amount) > Math.max(8, Math.abs(previousWheel) * 1.8);
    if (reversed || (used && renewed)) {
      delta = 0;
      used = false;
    }
    previousWheel = amount;
    if (used) return;
    delta += amount;
    if (Math.abs(delta) >= 20) {
      used = true;
      lastStep = performance.now();
      move(Math.sign(delta));
    }
  },
  { passive: false },
);

let start: Touch | undefined;
let swiped = false;
let lastOffset = 0;
work.addEventListener(
  'touchstart',
  (event) => {
    start = active && event.touches.length === 1 ? event.touches[0] : undefined;
    swiped = false;
    lastOffset = 0;
  },
  { passive: true },
);
work.addEventListener('touchcancel', () => {
  start = undefined;
});

function followSwipe(event: TouchEvent) {
  if (!start || event.touches.length > 1) return;
  const touch = Array.from(event.changedTouches).find((point) => point.identifier === start?.identifier);
  if (!touch) return;
  const dx = start.clientX - touch.clientX;
  const dy = start.clientY - touch.clientY;
  const offset = Math.abs(dx) > Math.abs(dy) ? dx : dy;
  if (!swiped && Math.abs(offset) >= 24) {
    swiped = true;
    move(Math.sign(offset));
  }
  if (swiped) {
    window.dispatchEvent(new CustomEvent('home:deck-scroll', { detail: offset - lastOffset }));
    lastOffset = offset;
    if (event.cancelable) event.preventDefault();
  }
}

work.addEventListener('touchmove', followSwipe, { passive: false });
work.addEventListener(
  'touchend',
  (event) => {
    followSwipe(event);
    start = undefined;
  },
  { passive: false },
);

window.addEventListener('keydown', (event) => {
  if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === ' ' && (event.target as Element).closest('button')) return;
  const direction = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.key)
    ? 1
    : ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)
      ? -1
      : event.key === ' '
        ? event.shiftKey
          ? -1
          : 1
        : 0;
  if (direction) {
    event.preventDefault();
    window.dispatchEvent(new CustomEvent('home:deck-scroll', { detail: direction * 90 }));
    move(direction);
  }
});
