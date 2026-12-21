import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyAnimationDuration, bodyMeterScale } from './bodyGraph.ts';

test('body graph compares the confirmed and if-eaten values without guessing missing amounts', () => {
  assert.deepEqual(bodyMeterScale(500, 650, true), { initial: 500 / 650, target: 1 });
  assert.equal(bodyMeterScale(500, null, true), null);
  assert.equal(bodyMeterScale(null, 150, false), null);
});

test('mobile body graph animation is short and respects reduced motion', () => {
  assert.ok(bodyAnimationDuration(false) < 1500);
  assert.equal(bodyAnimationDuration(true), 0);
});
