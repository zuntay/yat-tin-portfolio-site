import { keywordDrift, keywordPull, nearestKeywordIndices } from '../lib/hero-ink';
import { viewportAppearance } from '../lib/scroll-appearance';
import { homeTransitionAt, galleryHandoffAt, handoffClearRate } from '../lib/home-transition';
import { heroMotion, planEffectGroups, proximityStrength, type InkBounds } from '../lib/hero-proximity';

const statement = document.querySelector<HTMLElement>('[data-home-statement]');
const grid = document.querySelector<HTMLElement>('[data-home-grid]');

if (statement && grid) setupHomeScroll(statement, grid);

function setupHomeScroll(statement: HTMLElement, grid: HTMLElement) {
  window.scrollTo({ top: 0, behavior: 'instant' });
  const stream = document.querySelector<HTMLElement>('[data-thumbnail-stream]');
  const streamTrack = stream?.querySelector<HTMLElement>('.thumbnail-stream-track');
  function sizeStreamCards() {
    const cover = grid.querySelector<HTMLElement>('[data-project-card]:not([hidden]) .project-cover');
    if (!stream || !cover) return;
    // Layout dimensions exclude the scroll-reveal scale applied to real covers.
    stream.style.setProperty('--stream-card-width', `${cover.offsetWidth}px`);
    stream.style.setProperty('--stream-card-height', `${cover.offsetHeight}px`);
    stream.style.setProperty('--stream-card-radius', getComputedStyle(cover).borderRadius);
    stream.style.setProperty('--stream-gap', getComputedStyle(grid).columnGap);
  }
  sizeStreamCards();
  const heading = statement.querySelector('h1');
  if (heading?.textContent) heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
  // Build selectable letters once; geometry is cached rather than read every frame.
  statement.querySelectorAll('.statement-prose').forEach(prose => {
    const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
    textNodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      (node.textContent ?? '').split(/(\s+)/).forEach(part => {
        if (!part.trim()) { fragment.append(document.createTextNode(part)); return; }
        const word = document.createElement('span');
        word.className = 'hero-prose-word';
        for (const character of part) {
          const letter = document.createElement('span');
          letter.className = 'hero-prose-letter';
          letter.textContent = character;
          word.append(letter);
        }
        fragment.append(word);
      });
      node.replaceWith(fragment);
    });
  });
  const letters = [...statement.querySelectorAll<HTMLElement>('.hero-prose-word')].flatMap((word, index) =>
    [...word.querySelectorAll<HTMLElement>('.hero-prose-letter')].map(element => ({ element, word: index, left: 0, right: 0, top: 0, bottom: 0 })));
  type EffectUnit = InkBounds & { element: HTMLElement; strength: number; influencers: number[] };
  let effectUnits: EffectUnit[] = [];
  let candidates: EffectUnit[][] = [];
  const activeUnits = new Set<EffectUnit>();
  heading?.addEventListener('transitionend', event => {
    const letter = event.target;
    if (event.propertyName === '--hero-letter-tone' && letter instanceof HTMLElement && letter.classList.contains('hero-ink-unit') && Number(letter.style.getPropertyValue('--hero-letter-effect')) === 0) {
      letter.removeAttribute('data-affected');
      letter.removeAttribute('data-releasing');
      letter.style.removeProperty('--hero-letter-effect');
      letter.style.removeProperty('--hero-letter-tone');
    }
  });
  let entering = !location.hash && window.scrollY < 2;
  let queuedDestination: 'hero' | 'gallery' | undefined;
  if (entering) {
    const title = statement.querySelector('h1');
    const entrance = title?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2800, easing: 'cubic-bezier(.2,.6,.2,1)' });
    const directions = [[-1, -.65], [1, -.8], [-1, .5], [1, .6], [-.4, 1], [.6, -1]];
    const flights = [...statement.querySelectorAll<HTMLElement>('[data-home-keyword]')].map((word, i) => {
      const [x, y] = directions[i % directions.length];
      const destination = document.querySelector<HTMLElement>(`[data-keyword-destination="${word.dataset.homeKeyword}"]`);
      const accent = destination ? getComputedStyle(destination).getPropertyValue('--filter-color').trim() : '#202731';
      return word.animate([
        { opacity: 0, transform: `translate(${x * innerWidth * .4}px, ${y * innerHeight * .45}px) scale(.9)`, color: accent, textShadow: `0 0 20px ${accent}` },
        { opacity: 1, color: accent, textShadow: `0 0 16px ${accent}`, offset: .65 },
        { opacity: 1, transform: 'translate(0, 0) scale(1)', color: '#202731', textShadow: '0 0 0px transparent' }
      ], { duration: 2400, delay: i * 65, fill: 'backwards', easing: 'cubic-bezier(.22,.7,.25,1)' });
    });
    Promise.all([entrance, ...flights].filter((animation): animation is Animation => Boolean(animation)).map(animation => animation.finished.catch(() => {}))).then(() => {
      entering = false;
      blurDirty = true;
      schedule();
      previousY = window.scrollY;
      if (queuedDestination) glideTo(queuedDestination);
    });
    document.querySelectorAll('.site-header nav a').forEach((tab, i) => tab.animate([
      { opacity: 0, transform: 'translateY(7px) scale(.95)', filter: 'blur(2px)' },
      { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)' }
    ], { duration: 1800, delay: i * 120, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' }));
    requestAnimationFrame(() => window.dispatchEvent(new CustomEvent('flower:spin', { detail: { duration: Math.max(2800, 2400 + (flights.length - 1) * 65), id: 'home-soft-entry', speedRamp: 800 } })));
  }
  document.documentElement.classList.remove('home-entry-pending');
  const overlay = document.createElement('div');
  overlay.className = 'keyword-flight';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.append(overlay);

  const keywords = [...statement.querySelectorAll<HTMLElement>('[data-home-keyword]')].flatMap(source => {
    const anchor = source.parentElement;
    const destination = document.querySelector<HTMLElement>(`[data-keyword-destination="${source.dataset.homeKeyword}"]`);
    if (!anchor || !destination) return [];
    const word = document.createElement('span');
    word.textContent = source.textContent;
    overlay.append(word);
    const categoryColor = getComputedStyle(destination).getPropertyValue('--filter-color');
    source.style.setProperty('--keyword-accent', categoryColor);
    source.style.setProperty('--keyword-proximity-scale', String(heroMotion.proximityScale));
    source.style.setProperty('--keyword-hover-scale', String(heroMotion.hoverScale));
    word.style.setProperty('--flight-accent', categoryColor);
    return [{ source, anchor, destination, word, x: 0, y: 0, power: 0, flightScale: 1, cssX: '', cssY: '', cssPower: '' }];
  });

  const sidebar = document.querySelector<HTMLElement>('.home-gallery .filter-sidebar');
  const header = document.querySelector<HTMLElement>('.site-header');
  const compact = matchMedia('(max-width: 800px)');
  const revealTargets = [...document.querySelectorAll<HTMLElement>('[data-project-card], [data-home-reveal]')];
  let previousY = window.scrollY;
  let restingState: 'hero' | 'gallery' = previousY < triggerLine() ? 'hero' : 'gallery';
  let flightProgress = restingState === 'hero' ? 0 : 1;
  let exitProgress = flightProgress;
  let glideDestination = previousY;
  let pendingFocus: HTMLElement | undefined;
  let glideFrame = 0;
  let frame = 0;
  let lastFrame = 0;
  let lastIdlePaint = 0;
  let appearanceDirty = true;
  let geometryDirty = true;
  let blurDirty = true;
  let lastBlur = 0;
  let blurUntil = 0;
  type Bounds = { left: number; right: number; top: number; bottom: number; width: number; height: number };
  let anchorBounds: Bounds[] = [];
  let heroBottom = 0;
  let lastPresentation = '';
  let filterMotionUntil = 0;

  function cacheGeometry() {
    // Rebuild only when layout changes. Never regroup or measure letters on hover.
    statement.querySelectorAll('.hero-prose-group').forEach(group => group.replaceWith(...group.childNodes));
    letters.forEach(({ element }) => {
      element.classList.remove('hero-ink-unit');
      element.removeAttribute('data-affected');
      element.removeAttribute('data-releasing');
      element.style.removeProperty('--hero-letter-effect');
      element.style.removeProperty('--hero-letter-tone');
    });
    heroBottom = statement.getBoundingClientRect().bottom + scrollY;
    anchorBounds = keywords.map(({ anchor }) => {
      const rect = anchor.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top + scrollY, bottom: rect.bottom + scrollY, width: rect.width, height: rect.height };
    });
    if (compact.matches) {
      effectUnits = [];
      candidates = [];
      activeUnits.clear();
      geometryDirty = false;
      blurDirty = false;
      return;
    }
    letters.forEach(letter => {
      const rect = letter.element.getBoundingClientRect();
      letter.left = rect.left;
      letter.right = rect.right;
      // Ignore line-height leading when testing collisions with visible ink.
      letter.top = rect.top + scrollY + rect.height * .18;
      letter.bottom = rect.bottom + scrollY - rect.height * .18;
    });
    const plan = planEffectGroups(letters, anchorBounds);
    effectUnits = plan.map(({ letters: indices, influencers }) => {
      const first = letters[indices[0]];
      const last = letters[indices.at(-1)!];
      let element = first.element;
      if (indices.length > 1) {
        element = document.createElement('span');
        element.className = 'hero-prose-group';
        first.element.before(element);
        element.append(...indices.map(index => letters[index].element));
      }
      element.classList.add('hero-ink-unit');
      return { element, left: first.left, right: last.right, top: first.top, bottom: first.bottom, influencers, strength: 0 };
    });
    candidates = keywords.map((_, i) => effectUnits.filter(unit => unit.influencers.includes(i)));
    activeUnits.clear();
    geometryDirty = false;
    blurDirty = true;
  }

  let pointer: { x: number; y: number } | null = null;

  function selectionInStatement() {
    const selection = window.getSelection();
    return Boolean(selection && !selection.isCollapsed && statement.contains(selection.anchorNode));
  }

  function landingLine() {
    if (!compact.matches) return window.innerHeight * .2;
    // The menu is above the gallery on small screens. Keep it below the sticky header.
    return Math.max(window.innerHeight * .2, (header?.offsetHeight ?? 0) + (sidebar?.offsetHeight ?? 0) + 26);
  }

  function triggerLine() {
    return Math.max(36, window.innerHeight * .105);
  }

  function galleryTarget() {
    return Math.min(
      grid.getBoundingClientRect().top + window.scrollY - landingLine(),
      document.documentElement.scrollHeight - window.innerHeight
    );
  }

  function cancelAssist() {
    cancelAnimationFrame(glideFrame);
    glideFrame = 0;
    statement.inert = false;
    document.body.classList.remove('home-handoff');
  }

  function glideTo(state: 'hero' | 'gallery') {
    if (entering) { queuedDestination = state; return; }
    if (glideFrame) return;
    pointer = null;
    blurUntil = 0;
    statement.inert = true;
    document.body.classList.add('home-handoff');
    if (state === 'hero') window.dispatchEvent(new Event('home:reset-filter'));
    const from = window.scrollY;
    glideDestination = state === 'gallery' ? Math.max(0, galleryTarget() - (stream?.offsetHeight ?? 0) * (1 - flightProgress)) : 0;
    const destination = glideDestination;
    restingState = state;
    keywords.forEach(item => {
      const sourceFont = getComputedStyle(item.source);
      const destinationFont = getComputedStyle(item.destination);
      item.flightScale = parseFloat(destinationFont.fontSize) / parseFloat(sourceFont.fontSize);
      item.word.style.font = sourceFont.font;
      item.word.style.letterSpacing = sourceFont.letterSpacing;
    });
    // Freeze the current viewport of the loop. No new thumbnails feed in during exit.
    if (streamTrack) streamTrack.style.setProperty('animation-play-state', 'paused', 'important');
    if (state === 'gallery') streamTrack?.querySelectorAll<HTMLElement>('.stream-thumbnail').forEach(card => {
      const rect = card.getBoundingClientRect();
      card.style.visibility = rect.right <= 0 || rect.left >= innerWidth ? 'hidden' : 'visible';
    });
    if (statement.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    const start = performance.now();
    let clearAt: number | null = state === 'hero' ? 0 : null;
    // Include already-releasing units, not just the current active set. Their
    // filters must finish before a large scrolling surface starts moving.
    const clearing = effectUnits.filter(unit => unit.element.hasAttribute('data-affected'));
    clearing.forEach(unit => {
      unit.strength = 0;
      unit.element.setAttribute('data-releasing', '');
      unit.element.style.setProperty('--hero-letter-effect', '0');
      unit.element.style.setProperty('--hero-letter-tone', '0');
    });
    activeUnits.clear();
    const animations = clearing.flatMap(unit => unit.element.getAnimations());
    animations.forEach(animation => {
      const endTime = Number(animation.effect?.getComputedTiming().endTime ?? 0);
      animation.updatePlaybackRate(handoffClearRate(endTime, Number(animation.currentTime ?? 0)));
    });
    const finishClear = () => {
      clearing.forEach(({ element }) => {
        element.removeAttribute('data-affected');
        element.removeAttribute('data-releasing');
        element.style.removeProperty('--hero-letter-effect');
        element.style.removeProperty('--hero-letter-tone');
      });
      clearAt = performance.now() - start;
    };
    if (animations.length) Promise.all(animations.map(animation => animation.finished.catch(() => {}))).then(finishClear);
    else finishClear();
    function step(now: number) {
      const timeline = state === 'gallery' ? galleryHandoffAt(now - start, clearAt) : homeTransitionAt(now - start, state);
      exitProgress = timeline.exit;
      flightProgress = timeline.flight;
      const scrollProgress = state === 'gallery' ? timeline.flight : 1 - timeline.flight;
      window.scrollTo({ top: from + (destination - from) * scrollProgress, behavior: 'instant' });
      // One render per flight frame, rather than two competing RAF loops.
      if (frame) cancelAnimationFrame(frame);
      appearanceDirty = true;
      update(now);
      if (!timeline.complete) glideFrame = requestAnimationFrame(step);
      else {
        glideFrame = 0;
        statement.inert = false;
        document.body.classList.remove('home-handoff');
        previousY = window.scrollY;
        pendingFocus?.focus({ preventScroll: true });
        pendingFocus = undefined;
        if (state === 'hero') {
          window.dispatchEvent(new Event('home:reset-filter'));
          resumeStream();
        }
      }
    }
    glideFrame = requestAnimationFrame(step);
  }

  function resumeStream() {
    streamTrack?.querySelectorAll<HTMLElement>('.stream-thumbnail').forEach(card => card.style.removeProperty('visibility'));
    streamTrack?.style.removeProperty('animation-play-state');
  }

  function onScroll() {
    if (entering) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    const y = window.scrollY;
    const movement = y - previousY;
    previousY = y;
    if (!glideFrame && !selectionInStatement()) {
      if (restingState === 'hero' && movement > 0) glideTo('gallery');
      else if (restingState === 'gallery' && movement < 0 && y <= galleryTarget() + 2) glideTo('hero');
    }
    if (!glideFrame) scheduleAppearance();
  }

  function update(now: number) {
    frame = 0;
    // Ambient drift is cheap at 30fps; pointer interaction uses the display cadence.
    const interacting = entering || pointer !== null || now < blurUntil;
    if (!interacting && !glideFrame && now >= filterMotionUntil && !geometryDirty && !appearanceDirty && now - lastIdlePaint < 32) { schedule(); return; }
    lastIdlePaint = now;
    if (now < filterMotionUntil) appearanceDirty = true;
    if (geometryDirty) cacheGeometry();
    const reading = statement.contains(document.activeElement) || selectionInStatement();
    const progress = reading && !glideFrame ? 0 : flightProgress;
    const flying = progress > 0 && progress < 1;
    const heroVisible = heroBottom - scrollY > 0;
    const idle = progress === 0 && heroVisible && !reading && !document.hidden && !glideFrame;
    const blend = 1 - Math.exp(-Math.min(48, lastFrame ? now - lastFrame : 16) / 65);
    lastFrame = now;

    const positions = (idle || flying) ? keywords.map(({ destination }, i) => ({
      from: { ...anchorBounds[i], top: anchorBounds[i].top - scrollY, bottom: anchorBounds[i].bottom - scrollY },
      to: flying ? destination.getBoundingClientRect() : null
    })) : [];
    const nearby = idle && pointer ? positions.map(({ from }) => {
      const dx = pointer!.x - Math.max(from.left, Math.min(pointer!.x, from.right));
      const dy = pointer!.y - Math.max(from.top, Math.min(pointer!.y, from.bottom));
      return { dx, dy, distance: Math.hypot(dx, dy) };
    }) : [];
    const closest = nearestKeywordIndices(nearby.map(point => point.distance), 2);
    const appearance = appearanceDirty ? revealTargets.map(item => item.hidden || item.contains(document.activeElement)
      ? 1 : viewportAppearance(item.getBoundingClientRect().top, window.innerHeight)) : null;
    appearanceDirty = false;

    // Read the entrance animation only while it runs. After entry the same bounds
    // are derived from cached anchors and our own transforms, without layout reads.
    const sampleBlur = !compact.matches && (blurDirty || entering || now < blurUntil || (!idle && activeUnits.size > 0)) && now - lastBlur >= 50;
    const fields = sampleBlur && idle ? keywords.flatMap((item, i) => {
      const point = nearby[i];
      const direct = item.source.matches(':hover, :focus-visible, [aria-current]');
      const power = entering || direct ? 1 : point ? Math.min(1, keywordPull(point.dx, point.dy, 140, 10).strength * 1.4) : 0;
      if (power < .04) return [];
      const anchor = anchorBounds[i];
      const scale = (1 + heroMotion.proximityScale * item.power) * (direct ? heroMotion.hoverScale : 1);
      const width = anchor.width * scale;
      const height = anchor.height * scale;
      const left = anchor.left + item.x - (width - anchor.width) / 2;
      const top = anchor.top - scrollY + item.y - (height - anchor.height) / 2;
      const rect = entering ? item.source.getBoundingClientRect() : { left, right: left + width, top, bottom: top + height, height };
      return [{ keyword: i, left: rect.left - heroMotion.padding, right: rect.right + heroMotion.padding, top: rect.top + rect.height * .14 - heroMotion.padding, bottom: rect.bottom - rect.height * .14 + heroMotion.padding, power }];
    }) : [];

    const presentation = `${progress}|${exitProgress}|${reading}`;
    if (presentation !== lastPresentation) {
      statement.style.setProperty('--statement-presence', String(1 - exitProgress));
      document.body.style.setProperty('--stream-exit', String(exitProgress));
      document.body.style.setProperty('--home-flight', String(progress));
      document.body.classList.toggle('home-keywords-in-flight', flying);
      document.body.classList.toggle('home-keywords-docked', progress === 1);
      document.body.classList.toggle('home-stream-dismissed', exitProgress === 1 && progress > 0);
      document.body.style.setProperty('--filter-presence', String(reading ? 1 : progress));
      lastPresentation = presentation;
    }

    // Letter effects run separately at 20Hz; CSS handles the smooth feather/release.
    if (sampleBlur) {
      // Visit the active keyword's cached neighbours plus units that need release.
      // Neither distant letters nor unrelated keyword/letter pairs are evaluated.
      const strengths = new Map<EffectUnit, number>();
      activeUnits.forEach(unit => strengths.set(unit, 0));
      fields.forEach(field => {
        const bounds = { ...field, top: field.top + scrollY, bottom: field.bottom + scrollY };
        for (const unit of entering ? effectUnits : candidates[field.keyword]) {
          const strength = proximityStrength(unit, bounds) * field.power;
          if (strength > (strengths.get(unit) ?? 0)) strengths.set(unit, strength);
        }
      });
      for (const [unit, strength] of strengths) {
        if (Math.abs(strength - unit.strength) < .015 && strength !== 0) continue;
        if (strength === unit.strength) continue;
        unit.element.toggleAttribute('data-releasing', strength < unit.strength);
        unit.element.setAttribute('data-affected', '');
        unit.element.style.setProperty('--hero-letter-effect', String(strength));
        unit.element.style.setProperty('--hero-letter-tone', String(strength));
        unit.strength = strength;
        if (strength > 0) activeUnits.add(unit);
        else activeUnits.delete(unit);
      }
      blurDirty = false;
      lastBlur = now;
    }

    for (const [i, item] of keywords.entries()) {
      if (idle && !compact.matches) {
        const drift = keywordDrift(now / 1000, i, heroMotion.drift);
        const point = nearby[i];
        let power = 0;
        let pullX = 0;
        let pullY = 0;
        if (pointer && point) {
          const { from } = positions[i];
          const dx = pointer.x - (from.left + from.width / 2);
          const dy = pointer.y - (from.top + from.height / 2);
          const length = Math.max(1, Math.hypot(dx, dy));
          const pull = Math.max(closest.has(i) ? .15 : 0, Math.max(0, 1 - point.distance / 450) ** 3);
          pullX = (dx / length) * heroMotion.pullX * pull;
          pullY = (dy / length) * Math.min(heroMotion.pullY, from.height * heroMotion.pullYRatio) * pull;
          power = keywordPull(point.dx, point.dy, 140, 10).strength;
        }
        item.x += (drift.x + pullX - item.x) * blend;
        item.y += (drift.y + pullY - item.y) * blend;
        item.power += (power - item.power) * blend;
      } else if (!flying && !glideFrame) {
        item.x = item.y = item.power = 0;
      }

      const cssX = `${item.x.toFixed(1)}px`;
      const cssY = `${item.y.toFixed(1)}px`;
      const cssPower = item.power.toFixed(2);
      if (cssX !== item.cssX) { item.source.style.setProperty('--keyword-x', cssX); item.cssX = cssX; }
      if (cssY !== item.cssY) { item.source.style.setProperty('--keyword-y', cssY); item.cssY = cssY; }
      if (cssPower !== item.cssPower) { item.source.style.setProperty('--keyword-power', cssPower); item.cssPower = cssPower; }

      const position = positions[i];
      item.word.toggleAttribute('data-selected', item.source.hasAttribute('aria-current'));
      if (flying && position?.to) {
        const { from, to } = position;
        const x = from.left + item.x * (1 - progress) + (to.left - from.left) * progress;
        const y = from.top + item.y * (1 - progress) + (to.top - from.top) * progress + 26 * Math.sin(Math.PI * progress);
        item.word.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${1 + (item.flightScale - 1) * progress})`;
      }
    }

    if (appearance) revealTargets.forEach((item, i) => item.style.setProperty('--scroll-progress', String(appearance[i])));
    if (!glideFrame && ((idle && !compact.matches) || now < filterMotionUntil)) schedule();
    else lastFrame = 0;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function scheduleAppearance() {
    appearanceDirty = true;
    schedule();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    sizeStreamCards();
    geometryDirty = true;
    scheduleAppearance();
  });
  window.addEventListener('home:category-selected', event => {
    const category = (event as CustomEvent<string>).detail;
    pendingFocus = document.querySelector<HTMLElement>(`[data-filter="${category === 'work' ? '' : category}"]`) ?? undefined;
    glideTo('gallery');
  });
  window.addEventListener('home:filter-updated', event => {
    filterMotionUntil = (event as CustomEvent<{ animated: boolean }>).detail?.animated ? performance.now() + 800 : 0;
    scheduleAppearance();
  });
  // Commit before the first native scroll, then contain input until the flight lands.
  function beginScroll(direction: number) {
    if (entering || glideFrame || selectionInStatement()) return;
    if (restingState === 'hero' && direction > 0) glideTo('gallery');
    else if (restingState === 'gallery' && direction < 0 && window.scrollY <= galleryTarget() + 2) glideTo('hero');
  }
  window.addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    beginScroll(event.deltaY);
    if ((entering || glideFrame) && event.cancelable) event.preventDefault();
  }, { passive: false });
  let touchY: number | undefined;
  window.addEventListener('touchstart', event => { touchY = event.touches[0]?.clientY; }, { passive: true });
  window.addEventListener('touchmove', event => {
    const y = event.touches[0]?.clientY;
    if (y !== undefined && touchY !== undefined) beginScroll(touchY - y);
    touchY = y;
    if ((entering || glideFrame) && event.cancelable) event.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', () => { touchY = undefined; }, { passive: true });
  window.addEventListener('keydown', event => {
    const scrollKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];
    if (scrollKeys.includes(event.key) && !(event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]'))) {
      const upward = ['ArrowUp', 'PageUp', 'Home'].includes(event.key) || (event.key === ' ' && event.shiftKey);
      beginScroll(upward ? -1 : 1);
    }
    if ((entering || glideFrame) && scrollKeys.includes(event.key)) event.preventDefault();
    if (glideFrame && event.key === 'Escape') {
      cancelAssist();
      flightProgress = restingState === 'gallery' ? 1 : 0;
      exitProgress = flightProgress;
      if (restingState === 'hero') resumeStream();
      window.scrollTo({ top: glideDestination, behavior: 'instant' });
      scheduleAppearance();
    }
  });
  statement.addEventListener('pointermove', event => {
    if (compact.matches || event.pointerType !== 'mouse' || glideFrame || statement.inert) return;
    pointer = { x: event.clientX, y: event.clientY };
    blurDirty = true;
    blurUntil = performance.now() + 700;
    schedule();
  }, { passive: true });
  statement.addEventListener('pointerleave', () => { pointer = null; blurDirty = true; blurUntil = performance.now() + 700; schedule(); });
  window.addEventListener('pagehide', cancelAssist);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      cancelAssist();
      restingState = 'hero';
      flightProgress = exitProgress = previousY = 0;
      pendingFocus = undefined;
      resumeStream();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    scheduleAppearance();
  });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('focusin', scheduleAppearance);
  document.addEventListener('focusout', scheduleAppearance);
  document.addEventListener('selectionchange', schedule);
  const observer = new ResizeObserver(scheduleAppearance);
  observer.observe(statement);
  observer.observe(grid);
  document.fonts.ready.then(() => { sizeStreamCards(); geometryDirty = true; scheduleAppearance(); });
  schedule();
}
