const controls = [...document.querySelectorAll<HTMLAnchorElement>('[data-filter]')];
const cards = [...document.querySelectorAll<HTMLElement>('[data-project-card]')];
const count = document.querySelector<HTMLElement>('[data-result-count]');
const empty = document.querySelector<HTMLElement>('[data-filter-empty]');
const sidebar = document.querySelector<HTMLElement>('.filter-sidebar');
const grid = document.querySelector<HTMLElement>('[data-home-grid]');
let layoutFrame = 0;
function sizeCardRows() {
  layoutFrame = 0;
  cards.forEach(card => {
    // Reserve the same space below each card without stretching its neighbours.
    card.style.gridRowEnd = `span ${Math.ceil(card.offsetHeight + 40)}`;
  });
}
function scheduleCardRows() {
  if (!layoutFrame) layoutFrame = requestAnimationFrame(sizeCardRows);
}
if (grid) {
  const cardObserver = new ResizeObserver(scheduleCardRows);
  cards.forEach(card => cardObserver.observe(card));
  window.addEventListener('resize', scheduleCardRows);
  document.fonts.ready.then(scheduleCardRows);
  scheduleCardRows();
}
const moves = new Map<HTMLElement, Animation>();
let hasSelection = false;
let selectionReachedGallery = false;
const heroKeywords = [...document.querySelectorAll<HTMLAnchorElement>('[data-home-keyword]')];
const floatingLabels = controls.flatMap(control => {
  const label = control.querySelector<HTMLElement>('.filter-label');
  return label ? [{ control, label, strength: 0 }] : [];
});
let floatFrame = 0;
let lastFloatTime = 0;
let menuVisible = true;
let lastMenuPaint = 0;
function floatHighlighted(now: number) {
  floatFrame = 0;
  if (!menuVisible || document.hidden) { lastFloatTime = 0; return; }
  if (now - lastMenuPaint < 32) { floatFrame = requestAnimationFrame(floatHighlighted); return; }
  lastMenuPaint = now;
  const blend = 1 - Math.exp(-Math.min(48, lastFloatTime ? now - lastFloatTime : 16) / 220);
  lastFloatTime = now;
  let active = false;
  floatingLabels.forEach((item, index) => {
    const floating = item.control.hasAttribute('aria-current') || item.control.hasAttribute('data-project-highlight');
    if (!floating && item.strength === 0) return;
    item.strength += ((floating ? 1 : 0) - item.strength) * blend;
    if (!floating && item.strength < .001) item.strength = 0;
    active ||= floating || item.strength > 0;
    const phase = now / 1000 + index * .8;
    item.label.style.setProperty('--selected-float-x', `${Math.sin(phase * .9) * 5 * item.strength}px`);
    item.label.style.setProperty('--selected-float-y', `${Math.sin(phase * 1.25) * 7 * item.strength}px`);
  });
  if (active) floatFrame = requestAnimationFrame(floatHighlighted);
  else lastFloatTime = 0;
}
if (sidebar) new IntersectionObserver(([entry]) => {
  menuVisible = entry.isIntersecting;
  if (menuVisible && !floatFrame) floatFrame = requestAnimationFrame(floatHighlighted);
}).observe(sidebar);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && menuVisible && !floatFrame) floatFrame = requestAnimationFrame(floatHighlighted);
});
// Measure the actual menu so translated/wrapped labels stay centred too.
if (sidebar) new ResizeObserver(([entry]) => {
  sidebar.style.setProperty('--filter-menu-height', `${entry.borderBoxSize[0]?.blockSize ?? sidebar.offsetHeight}px`);
}).observe(sidebar);
function applyFilter(animate = false) {
  highlightProject();
  const requested = new URL(location.href).searchParams.get('category') || '';
  const selected = controls.some(control => control.dataset.filter === requested) ? requested : '';
  const before = animate ? new Map(cards.map(card => [card, card.getBoundingClientRect()])) : null;
  moves.forEach(animation => animation.cancel());
  moves.clear();
  const matches = (card: HTMLElement) => !selected || (selected === 'awarded' ? card.dataset.recognised === 'true' : Boolean(card.dataset.categories?.split(' ').includes(selected)));
  const ordered = [...cards].sort((a, b) => Number(matches(b)) - Number(matches(a)));
  let visible = 0;
  ordered.forEach(card => {
    card.hidden = false;
    const match = matches(card);
    card.toggleAttribute('data-filter-dimmed', !match);
    if (match) visible++;
    grid?.insertBefore(card, empty ?? null);
  });
  if (before) {
    const after = new Map(cards.map(card => [card, card.getBoundingClientRect()]));
    cards.forEach(card => {
      const first = before.get(card)!;
      const last = after.get(card)!;
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      const move = card.animate([
        { transform: `translate3d(${dx}px, ${dy}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' }
      ], { duration: 750, easing: 'cubic-bezier(.2,.7,.2,1)' });
      moves.set(card, move);
      move.finished.then(() => { if (moves.get(card) === move) moves.delete(card); }).catch(() => {});
    });
  }
  controls.forEach(control => {
    if (hasSelection && control.dataset.filter === selected) control.setAttribute('aria-current', 'true');
    else control.removeAttribute('aria-current');
  });
  heroKeywords.forEach(keyword => {
    if (hasSelection && keyword.dataset.homeKeyword === (selected || 'work')) keyword.setAttribute('aria-current', 'true');
    else keyword.removeAttribute('aria-current');
  });
  if (!floatFrame) floatFrame = requestAnimationFrame(floatHighlighted);
  if (empty) empty.hidden = visible > 0;
  const label = controls.find(c => c.dataset.filter === selected)?.textContent?.trim();
  if (count) count.textContent = selected ? `${visible} matching ${visible === 1 ? 'project' : 'projects'} in ${label}; ${cards.length - visible} other projects dimmed` : `${cards.length} projects in all work`;
  window.dispatchEvent(new CustomEvent('home:filter-updated', { detail: { animated: animate } }));
}
function highlightProject(card?: HTMLElement) {
  const categories = card ? [...(card.dataset.categories?.split(' ') ?? []), ...(card.dataset.recognised === 'true' ? ['awarded'] : [])] : [];
  [...controls, ...heroKeywords].forEach(keyword => {
    const category = keyword.dataset.filter === '' ? 'work' : keyword.dataset.filter ?? keyword.dataset.homeKeyword;
    keyword.toggleAttribute('data-project-highlight', Boolean(category && categories.includes(category)));
  });
  // Selection and project hover share one continuous float, including a gentle settle.
  if (!floatFrame) floatFrame = requestAnimationFrame(floatHighlighted);
}
cards.forEach(card => {
  card.addEventListener('pointerenter', () => highlightProject(card));
  card.addEventListener('pointerleave', () => highlightProject());
  card.addEventListener('focusin', () => highlightProject(card));
  card.addEventListener('focusout', event => {
    if (!(event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) highlightProject();
  });
});
const filterLinks = [...controls, ...heroKeywords];
filterLinks.forEach(control => control.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  hasSelection = true;
  history.pushState(null, '', control.href);
  // Hero clicks prepare the offscreen grid; animate rearrangement in the menu,
  // where the cards are actually visible, rather than behind the hero exit.
  applyFilter(!control.hasAttribute('data-home-keyword'));
  if (control.hasAttribute('data-home-keyword')) {
    window.dispatchEvent(new CustomEvent('home:category-selected', { detail: control.dataset.homeKeyword }));
  }
  // The reset link disappears with its empty state; keep keyboard focus usable.
  if (empty?.contains(control)) controls.find(c => c.dataset.filter === '' && !empty.contains(c))?.focus({ preventScroll: true });
}));
function resetSelection() {
  if (!hasSelection && !new URL(location.href).searchParams.has('category')) return;
  hasSelection = false;
  selectionReachedGallery = false;
  const url = new URL(location.href);
  url.searchParams.delete('category');
  url.hash = '';
  history.replaceState(history.state, '', url.pathname + url.search);
  applyFilter(true);
}
window.addEventListener('home:reset-filter', resetSelection);
// Also cover native scrollbar, Home-key and browser restoration paths.
window.addEventListener('scroll', () => {
  if (!hasSelection) return;
  if (scrollY > innerHeight * .2) selectionReachedGallery = true;
  else if (scrollY <= 1 && selectionReachedGallery) resetSelection();
}, { passive: true });
window.addEventListener('popstate', () => {
  hasSelection = new URL(location.href).searchParams.has('category');
  applyFilter(true);
});
window.addEventListener('pageshow', event => { if (event.persisted) resetSelection(); });
applyFilter();


