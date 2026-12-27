export function pilePreview(cards: HTMLElement[], activate: (card: HTMLElement) => void) {
  const tip = document.createElement('aside');
  tip.className = 'pile-tooltip';
  tip.hidden = true;
  tip.setAttribute('aria-hidden', 'true');
  const title = document.createElement('strong');
  const brief = document.createElement('span');
  tip.append(title, brief);
  document.body.append(tip);

  let lifted: HTMLElement | undefined;
  let original: DOMRect | undefined;
  function clear() {
    lifted?.removeAttribute('data-preview');
    lifted = undefined;
    original = undefined;
    tip.hidden = true;
  }
  const buttons = cards.map((card) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pile-select';
    button.hidden = true;
    button.setAttribute('aria-label', 'Select ' + card.querySelector('h3')!.textContent);
    card.append(button);
    button.addEventListener('click', () => {
      activate(card);
      card.querySelector<HTMLAnchorElement>('h3 a')?.focus({ preventScroll: true });
    });
    return button;
  });

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !document.documentElement.classList.contains('deck-active')) return;
    const target = (event.target as Element).closest<HTMLElement>(
      '[data-place="next"], [data-place="lower"]',
    );
    if (target !== lifted) {
      // Retain the original hit area as the card lifts away from the pointer.
      const overOrigin =
        original &&
        event.clientX >= original.left &&
        event.clientX <= original.right &&
        event.clientY >= original.top &&
        event.clientY <= original.bottom;
      if (!overOrigin) {
        clear();
        if (target) {
          lifted = target;
          original = target.getBoundingClientRect();
          target.setAttribute('data-preview', '');
          title.textContent = target.querySelector('h3')!.textContent;
          brief.textContent = target.querySelector('.card-subtitle')!.textContent;
          tip.hidden = false;
        }
      }
    }
    if (lifted) {
      const x = Math.max(8, Math.min(event.clientX + 16, innerWidth - tip.offsetWidth - 8));
      const y =
        event.clientY + tip.offsetHeight + 22 < innerHeight
          ? event.clientY + 16
          : event.clientY - tip.offsetHeight - 12;
      tip.style.transform = 'translate(' + x + 'px,' + Math.max(8, y) + 'px)';
    }
  });
  // A click in the small gap exposed by the lift still selects the preview.
  document.addEventListener(
    'click',
    (event) => {
      if (!lifted || !original || !event.detail || lifted.contains(event.target as Node)) return;
      if (
        event.clientX >= original.left &&
        event.clientX <= original.right &&
        event.clientY >= original.top &&
        event.clientY <= original.bottom
      ) {
        event.preventDefault();
        event.stopPropagation();
        activate(lifted);
      }
    },
    true,
  );
  document.documentElement.addEventListener('pointerleave', clear);
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse') clear();
  });
  window.addEventListener('blur', clear);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') clear();
  });
  return function update(current?: HTMLElement) {
    clear();
    cards.forEach((card, i) => {
      buttons[i].hidden = card === current;
    });
  };
}
