const title = document.querySelector('[data-case-title]');
if (title) new IntersectionObserver(([entry]) => {
  document.body.classList.toggle('title-passed', !entry.isIntersecting && entry.boundingClientRect.top < 0);
}, { rootMargin: '-120px 0px 0px 0px' }).observe(title);
const links = [...document.querySelectorAll<HTMLAnchorElement>('.case-sidebar nav a')];
const sections = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1)))).filter((s): s is HTMLElement => Boolean(s));
if (sections.length) {
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting);
    if (!visible.length) return;
    const id = visible[0].target.id;
    links.forEach(link => {
      const current = link.hash === `#${id}`;
      link.classList.toggle('is-current', current);
      if (current) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-15% 0px -65% 0px' });
  sections.forEach(section => observer.observe(section));
}
