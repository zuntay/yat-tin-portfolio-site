// Keep the links in their responsive layout slots and simulate motion relative
// to those slots. The menu-to-slot flight owns the separate translate property.
export function floatingCategories(area: HTMLElement, reduced: MediaQueryList) {
  let frame = 0;
  let last = 0;
  let movers: ReturnType<typeof measure> = [];

  function measure(): Array<{
    link: HTMLAnchorElement;
    left: number;
    top: number;
    width: number;
    height: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    phase: number;
    tilt: number;
  }> {
    return Array.from(area.querySelectorAll('a'), (link, i) => {
      const previous = movers.find((body) => body.link === link);
      const width = link.offsetWidth;
      const height = link.offsetHeight;
      return {
        link,
        left: link.offsetLeft,
        top: link.offsetTop,
        width,
        height,
        x: previous?.x ?? 0,
        y: previous?.y ?? 0,
        vx: previous?.vx ?? Math.cos(1 + i * 2.4) * 29,
        vy: previous?.vy ?? Math.sin(1 + i * 2.4) * 26,
        tilt: previous?.tilt ?? 0,
        phase: i * 2.3,
      };
    });
  }

  function tick(now: number) {
    frame = 0;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const w = area.clientWidth,
      h = area.clientHeight;
    const boxes = movers.map((body) => {
      const held = body.link.matches(':hover,:focus-visible');
      if (!held) body.tilt = Math.sin(now / 2100 + body.phase) * 11;
      const tilt = body.tilt;
      const angle = (Math.abs(tilt) * Math.PI) / 180;
      const rx = (body.width * Math.cos(angle) + body.height * Math.sin(angle)) / 2;
      const ry = (body.height * Math.cos(angle) + body.width * Math.sin(angle)) / 2;
      const cx = body.left + body.width / 2,
        cy = body.top + body.height / 2;
      if (!held) {
        body.x += body.vx * dt;
        body.y += body.vy * dt;
      }
      const limit = (n: number, radius: number, size: number) =>
        Math.max(Math.min(radius + 3, size / 2), Math.min(n, Math.max(size / 2, size - radius - 3)));
      const x = limit(cx + body.x, rx, w),
        y = limit(cy + body.y, ry, h);
      if (Math.abs(cx + body.x - x) > 0.01) body.vx = x < w / 2 ? Math.abs(body.vx) : -Math.abs(body.vx);
      if (Math.abs(cy + body.y - y) > 0.01) body.vy = y < h / 2 ? Math.abs(body.vy) : -Math.abs(body.vy);
      body.x = x - cx;
      body.y = y - cy;
      body.link.style.transform =
        'translate(' +
        body.x.toFixed(2) +
        'px,' +
        body.y.toFixed(2) +
        'px) rotate(' +
        tilt.toFixed(2) +
        'deg)';
      return { body, x, y, rx, ry, held };
    });
    for (let i = 0; i < boxes.length; i++) {
      for (const b of boxes.slice(i + 1)) {
        const a = boxes[i];
        const dx = b.x - a.x,
          dy = b.y - a.y;
        const overlapX = a.rx + b.rx + 4 - Math.abs(dx);
        const overlapY = a.ry + b.ry + 4 - Math.abs(dy);
        if (overlapX <= 0 || overlapY <= 0) continue;
        const horizontal = overlapX < overlapY;
        const velocity = horizontal ? 'vx' : 'vy';
        const sign = Math.sign(horizontal ? dx : dy) || 1;
        const axis = horizontal ? 'x' : 'y';
        const push = Math.min(horizontal ? overlapX : overlapY, 45 * dt);
        if (!a.held) {
          a.body[axis] -= sign * push * (b.held ? 1 : 0.5);
          a.body[velocity] = -sign * Math.max(10, Math.abs(a.body[velocity]));
        }
        if (!b.held) {
          b.body[axis] += sign * push * (a.held ? 1 : 0.5);
          b.body[velocity] = sign * Math.max(10, Math.abs(b.body[velocity]));
        }
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    movers = measure();
    if (!movers.length || document.hidden || reduced.matches) {
      movers.forEach(({ link }) => link.style.removeProperty('transform'));
      return;
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(refresh).observe(area);
  document.fonts.ready.then(refresh);
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  return refresh;
}
