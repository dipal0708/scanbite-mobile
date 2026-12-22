import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bodyGraphAmount,
  bodyAnimationDuration,
  bodyFoodFacts,
  bodyMeterScale,
  bodyOverviewValues,
  replacementPreviewReady,
} from './bodyGraph.ts';

test('repeated Today and preview toggles only select the matching server amount', () => {
  const sodium = {
    today: { value: 500, status: 'known' },
    ifEaten: { value: 650, status: 'known' },
  };
  const views = ['today', 'ifEaten', 'today', 'ifEaten', 'today'];
  assert.deepEqual(
    views.map((view) => bodyGraphAmount(sodium, view).value),
    [500, 650, 500, 650, 500],
  );
  assert.equal(sodium.today.value, 500);
  assert.equal(sodium.ifEaten.value, 650);
});

test('diary edits require an API response that confirms replacement support', () => {
  assert.equal(replacementPreviewReady({ replacedDiaryId: 'entry-1' }, 'entry-1'), true);
  assert.equal(replacementPreviewReady({ replacedDiaryId: null }, 'entry-1'), false);
  assert.equal(replacementPreviewReady({}, 'entry-1'), false);
  assert.equal(replacementPreviewReady(undefined, 'entry-1'), false);
});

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

test('mobile food facts exclude unknown and zero amounts', () => {
  const facts = bodyFoodFacts({
    nutrients: [
      { key: 'fiber', role: 'target', item: { value: 3, status: 'known' } },
      { key: 'sodium', role: 'limit', item: { value: 120, status: 'known' } },
      { key: 'sugar', role: 'limit', item: { value: null, status: 'unknown' } },
      { key: 'protein', role: 'target', item: { value: 0, status: 'known' } },
    ],
  });
  assert.deepEqual(
    facts.positives.map((item) => item.key),
    ['fiber'],
  );
  assert.deepEqual(
    facts.considerations.map((item) => item.key),
    ['sodium'],
  );
  assert.equal(facts.hasSugar, false);
});
