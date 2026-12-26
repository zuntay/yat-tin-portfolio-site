import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
const home = fs.readFileSync('dist/index.html', 'utf8');
const cards = [...home.matchAll(/<article\b[^>]*class="project-card"[^>]*data-categories="([^"]+)"/g)].map(m => m[1].split(' '));

test('public categories preserve the supplied membership contract', () => {
  assert.equal(cards.length, 7);
  for (const [id, expected] of Object.entries({ 'interaction-design':5, 'ux-ui':2, 'ux-research':1, 'industrial-design':4, dfm:2, 'project-management':2 })) {
    assert.equal(cards.filter(ids => ids.includes(id)).length, expected, id);
  }
  const menu = home.match(/<nav class="category-filters"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...menu.matchAll(/data-filter="([^"]*)"/g)].map(m => m[1]),
    ['', 'awarded', 'industrial-design', 'interaction-design', 'ux-research', 'ux-ui', 'dfm', 'project-management']);
  const recognition = [...home.matchAll(/data-project-card data-categories="[^"]+" data-recognised="(true|false)"/g)].map(match => match[1]);
  assert.deepEqual(recognition, ['true', 'true', 'false', 'false', 'false', 'false', 'false']);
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
  assert.equal(keywords.length, 7);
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
 assert.equal(routes.length,7);
 for(const route of routes){
  const html=fs.readFileSync(`dist/projects/${route}/index.html`,'utf8');
  const hero=html.match(/<div class="case-hero">([\s\S]*?)<header class="case-title"/)[1];
  assert.doesNotMatch(hero,/<a\b/);assert.match(hero,/class="case-hero-frame"/);
  assert.match(hero,/sizes="100vw"/);assert.doesNotMatch(hero,/undefined/);
  assert.match(hero,/object-position: center (top|center|bottom)/);
 }
});
