import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyAnimationDuration, bodyMeterScale, bodyOverviewValues } from './bodyGraph.ts';

test('body graph compares the confirmed and if-eaten values without guessing missing amounts', () => {
  assert.deepEqual(bodyMeterScale(500, 650, true), { initial: 500 / 650, target: 1 });
  assert.equal(bodyMeterScale(500, null, true), null);
  assert.equal(bodyMeterScale(null, 150, false), null);
});

test('mobile body graph animation is short and respects reduced motion', () => {
  assert.ok(bodyAnimationDuration(false) < 1500);
  assert.equal(bodyAnimationDuration(true), 0);
});

test('mobile overview only shows sourced daily shares when both amounts are known', () => {
  assert.deepEqual(bodyOverviewValues(55, 86, 100), {
    known: true,
    todayPercent: (55 / 86) * 100,
    withItemPercent: 100,
    referencePercent: 86,
  });
  assert.equal(bodyOverviewValues(null, 86, 100).known, false);
  assert.equal(bodyOverviewValues(55, 86, null).referencePercent, null);
});
