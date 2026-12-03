import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = stripTypeScriptTypes(fs.readFileSync('src/lib/hero-proximity.ts', 'utf8'));
const { heroMotion: motion, planEffectGroups, proximityStrength } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

const anchors = [
  { left: 100, right: 340, top: 40, bottom: 80 },
  { left: 420, right: 600, top: 110, bottom: 190 },
];
const letters = [0, 45, 90, 135, 180].flatMap((top, row) => Array.from({ length: 90 }, (_, i) => ({
  left: i * 8, right: i * 8 + 7, top, bottom: top + 25, word: row * 20 + Math.floor(i / 6),
})));

// Generate actual ink fields independently from the broad-phase envelope.
function fieldsAtLimits(anchor) {
  const width = anchor.right - anchor.left;
  const height = anchor.bottom - anchor.top;
  const fields = [];
  for (const scale of [1, 1.12, 1.12 * 1.14]) {
    const verticalLimit = Math.min(28, height * .48) + 2.24;
    for (const x of [-12.24, 0, 12.24]) for (const y of [-verticalLimit, 0, verticalLimit]) {
      const left = anchor.left + x - width * (scale - 1) / 2;
      const top = anchor.top + y - height * (scale - 1) / 2;
      fields.push({ left: left - 4, right: left + width * scale + 4, top: top + height * scale * .14 - 4, bottom: top + height * scale * .86 + 4 });
    }
  }
  return fields;
}

test('cached neighbours cover every letter reached at the movement and scale limits', () => {
  const groups = planEffectGroups(letters, anchors);
  assert.deepEqual(groups.flatMap(group => group.letters), letters.map((_, i) => i));
  anchors.forEach((anchor, keyword) => {
    const candidates = new Set(groups.filter(group => group.influencers.includes(keyword)).flatMap(group => group.letters));
    assert.ok(candidates.size < letters.length / 2, 'distant letters should not enter the pointer workload');
    for (const field of fieldsAtLimits(anchor)) letters.forEach((letter, index) => {
      if (proximityStrength(letter, field) > 0) assert.ok(candidates.has(index), `missed letter ${index} for keyword ${keyword}`);
    });
  });
});

test('grouped letters retain the same feather strength throughout the full movement range', () => {
  const groups = planEffectGroups(letters, anchors);
  assert.ok(groups.some(group => group.letters.length > 1), 'stable interior letters should share a layer');
  assert.ok(groups.some(group => group.letters.length === 1 && group.influencers.length), 'edge letters should stay independent');
  for (const group of groups) {
    if (group.letters.length < 2) continue;
    const members = group.letters.map(index => letters[index]);
    assert.ok(members.every(letter => letter.word === members[0].word));
    for (const anchor of anchors) for (const field of fieldsAtLimits(anchor)) {
      const expected = proximityStrength(members[0], field);
      members.forEach(letter => assert.ok(Math.abs(proximityStrength(letter, field) - expected) < 1e-10));
    }
  }
});

test('replanning after layout changes replaces the old influence membership', () => {
  const old = planEffectGroups(letters, [anchors[0]]).filter(group => group.influencers.length).flatMap(group => group.letters);
  const moved = { ...anchors[0], left: anchors[0].left + 350, right: anchors[0].right + 350 };
  const next = planEffectGroups(letters, [moved]).filter(group => group.influencers.length).flatMap(group => group.letters);
  assert.notDeepEqual(next, old);
  assert.ok(next.some(index => !old.includes(index)));
  assert.ok(old.some(index => !next.includes(index)));
  assert.equal(motion.feather, 24);
});
