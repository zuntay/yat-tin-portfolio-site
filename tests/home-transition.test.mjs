import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const appearance = fs.readFileSync('src/lib/scroll-appearance.ts', 'utf8');
const timeline = fs.readFileSync('src/lib/home-transition.ts', 'utf8').replace(/^import .*;\n/, '');
const source = stripTypeScriptTypes(appearance + '\n' + timeline);
const { homeTransitionAt: at, homeTransitionDuration: duration, galleryHandoffAt: handoff, handoffClearRate } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('thumbnail exit overlaps blur release while scroll waits for clear text', () => {
  assert.ok(handoff(500, null).exit > 0);
  assert.equal(handoff(2200, null).flight, 0);
  assert.equal(handoff(2000, 2000).flight, 0);
  assert.ok(handoff(2400, 2000).flight > 0);
  assert.equal(handoff(3250, 2000).complete, true);
});
test('early-cleared text still waits until thumbnails fully exit', () => {
  const early = handoff(400, 0);
  assert.equal(early.flight, 0);
  assert.ok(early.exit < 1);
  assert.equal(handoff(1400,350).flight,0);
  assert.ok(handoff(1500,350).flight>0);
});
test('both fresh and partially completed blur releases finish within 350ms without rewinding', () => {
  for (const current of [0,500,1800,2000]) {
    const rate=handoffClearRate(2000,current);
    assert.ok(rate>=1);
    assert.ok((2000-current)/rate<=350);
  }
});
test('thumbnail exit finishes before scrolling or keyword flight begins', () => {
  assert.deepEqual(at(0, 'gallery'), { exit: 0, flight: 0, complete: false });
  assert.ok(at(700, 'gallery').exit > 0);
  assert.equal(at(1399, 'gallery').flight, 0);
  assert.equal(at(1400, 'gallery').exit, 1);
  assert.ok(at(1900, 'gallery').flight > 0);
  assert.deepEqual(at(duration, 'gallery'), { exit: 1, flight: 1, complete: true });
});
test('reverse restores the floating keywords before prose and stream return', () => {
  assert.equal(at(500, 'hero').exit, 1);
  assert.ok(at(500, 'hero').flight < 1);
  assert.equal(at(1250, 'hero').flight, 0);
  assert.deepEqual(at(duration, 'hero'), { exit: 0, flight: 0, complete: true });
});
