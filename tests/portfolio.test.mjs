import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
const home = fs.readFileSync('dist/index.html', 'utf8');
const cards = [...home.matchAll(/<article\b[^>]*class="project-card"[^>]*data-categories="([^"]+)"/g)].map(m => m[1].split(' '));

test('public categories preserve the supplied membership contract', () => {
  assert.equal(cards.length, 11);
  for (const [id, expected] of Object.entries({ 'interaction-design':7, 'ux-ui':3, 'industrial-design':8, dfm:2, 'project-management':2 })) {
    assert.equal(cards.filter(ids => ids.includes(id)).length, expected, id);
  }
  const menu = home.match(/<nav class="category-filters"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...menu.matchAll(/data-filter="([^"]*)"/g)].map(m => m[1]),
    ['', 'awarded', 'industrial-design', 'interaction-design', 'ux-ui', 'dfm', 'project-management']);
  assert.match(menu, /data-keyword-destination="ux-ui">UX design<\/span>/);
  assert.doesNotMatch(home, /UX\/UI design/i);
  assert.doesNotMatch(home, /ux-research|UX research/i);
  const commute = fs.readFileSync('dist/projects/commute-companion/index.html', 'utf8');
  assert.match(commute, /UX research/i);
  const recognition = [...home.matchAll(/data-project-card data-categories="[^"]+" data-recognised="(true|false)"/g)].map(match => match[1]);
  assert.deepEqual(recognition, ['true', 'true', ...Array(9).fill('false')]);
  assert.match(home, /data-filter-empty hidden/);
});

test('all built internal links and image sources resolve locally', () => {
  const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(f => f.isDirectory() ? walk(path.join(dir,f.name)) : [path.join(dir,f.name)]);
  for (const file of walk('dist').filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(file,'utf8');
    for (const match of html.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) {
      const url = decodeURIComponent(match[1]);
      const target = path.join('dist', url.endsWith('/') ? `${url}index.html` : url);
      assert.ok(fs.existsSync(target), `${file}: missing ${url}`);
    }
  }
});

const source = stripTypeScriptTypes(fs.readFileSync('src/lib/motion.ts','utf8'));
const { chooseDestination } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('flower never chooses current page and handles empty/deduplicated routes', () => {
  assert.equal(chooseDestination(['/','/bio/','/bio'], '/bio?from=work', 1), '/');
  assert.equal(chooseDestination(['/bio','/bio/'], '/bio/'), null);
  assert.equal(chooseDestination([], '/'), null);
  assert.equal(chooseDestination(['/','/bio/','/projects/rooted/'], '/', 0), '/bio/');
});

test('each statement keyword links to its category and has a matching landing label', () => {
  const keywords = [...home.matchAll(/data-home-keyword="([^"]+)" href="([^"]+)"/g)];
  assert.equal(keywords.length, 6);
  assert.doesNotMatch(home, /home-entrance|data-ink-fill|data-fabric-canvas/);
  for (const [, id, href] of keywords) {
    assert.equal(href, id === 'work' ? '/#work' : `/?category=${id}#work`);
    assert.ok(home.includes(`data-filter="${id === 'work' ? '' : id}"`));
    assert.ok(home.includes(`data-keyword-destination="${id}"`));
    if (!['work', 'awarded'].includes(id)) assert.ok(cards.some(categories => categories.includes(id)), id);
  }
});

test('case-study hero is a non-clickable full-width image with a valid focal position',()=>{
 const routes=fs.readdirSync('dist/projects');
 assert.equal(routes.length,11);
 for(const route of routes){
  const html=fs.readFileSync(`dist/projects/${route}/index.html`,'utf8');
  const hero=html.match(/<div class="case-hero">([\s\S]*?)<header class="case-title"/)[1];
  assert.doesNotMatch(hero,/<a\b/);assert.match(hero,/class="case-hero-frame"/);
  assert.ok(hero.includes(route === 'commute-companion' ? 'sizes="max(100vw, 170svh)"' : 'sizes="100vw"'));assert.doesNotMatch(hero,/undefined/);
  assert.match(hero,/object-position: center (top|center|bottom)/);
 }
});

test('Commute Companion keeps the team film, direct fallback and playable prototype', () => {
  const page = fs.readFileSync('dist/projects/commute-companion/index.html', 'utf8');
  const film = page.match(/<iframe[^>]+data-film="([^"]+)"/);
  assert.ok(film);
  assert.ok(page.includes('https://www.youtube.com/watch?v=' + film[1]));
  assert.match(page, /href="https:\/\/www\.figma\.com\/proto\//);
});

test('Commute Companion shows the route on the phone in both bus scenes', () => {
  const card = home.match(/<article id="project-commute-companion"[\s\S]*?<\/article>/)[0];
  const page = fs.readFileSync('dist/projects/commute-companion/index.html', 'utf8');
  const hero = page.split('<header class="case-title"')[0];
  assert.match(card, /window-seat-\d+\.webp/);
  assert.doesNotMatch(card, /commute-alert/);
  assert.match(hero, /on-the-bus-\d+\.webp/);
  assert.equal(hero.split('class="case-hero-frame"').at(-1).match(/<img\b/g).length, 1);
});
