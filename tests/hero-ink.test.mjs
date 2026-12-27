import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = stripTypeScriptTypes(fs.readFileSync('src/lib/hero-ink.ts', 'utf8'));
test('keyword attraction fades with distance and never exceeds its displacement limit', async () => {
  const { keywordPull } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  );
  assert.equal(keywordPull(151, 0, 150, 5).strength, 0);
  assert.equal(keywordPull(0, 0, 150, 5).strength, 1);
  assert.ok(keywordPull(20, 0, 150, 5).strength > keywordPull(90, 0, 150, 5).strength);
  for (let x = -200; x <= 200; x += 10)
    for (let y = -200; y <= 200; y += 10) {
      const pull = keywordPull(x, y, 150, 5);
      assert.ok(Math.hypot(pull.x, pull.y) <= 5 + 1e-9);
      assert.ok(pull.x * x >= 0 && pull.y * y >= 0);
    }
});

test('idle drift is continuous, varied and bounded', async () => {
  const { keywordDrift } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  );
  const first = keywordDrift(1, 0, 1.4),
    next = keywordDrift(1.016, 0, 1.4);
  assert.ok(Math.hypot(next.x - first.x, next.y - first.y) < 0.05);
  assert.notDeepEqual(first, keywordDrift(1, 1, 1.4));
  for (let t = 0; t < 200; t += 0.3) {
    const p = keywordDrift(t, 2, 1.4);
    assert.ok(Math.hypot(p.x, p.y) <= 1.4);
  }
});

test('edge attraction always includes the two nearest available keywords', async () => {
  const { nearestKeywordIndices } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  );
  assert.deepEqual([...nearestKeywordIndices([800, 1200, 900, 1500], 2)], [0, 2]);
  assert.deepEqual([...nearestKeywordIndices([Infinity, 700], 2)], [1]);
});
