import assert from 'node:assert/strict';
import test from 'node:test';
import { organParts, organPartForBodyArea } from './organMap.ts';

test('anatomical map exposes all 14 stable parts with unique in-viewBox anchors', () => {
  const expected = [
    'brain',
    'teeth',
    'trachea',
    'bronchi',
    'lungs',
    'heart',
    'biceps',
    'liver',
    'stomach',
    'gallbladder',
    'smallIntestine',
    'largeIntestine',
    'femur',
    'kneecap',
  ];
  assert.deepEqual(
    organParts.map((part) => part.id),
    expected,
  );
  assert.equal(new Set(organParts.map((part) => `${part.anchor.x}:${part.anchor.y}`)).size, 14);
  for (const part of organParts) {
    assert.ok(part.anchor.x >= 70 && part.anchor.x <= 330);
    assert.ok(part.anchor.y >= 0 && part.anchor.y <= 390);
    assert.ok(part.labelY >= 0 && part.labelY <= 390);
  }
});

test('all nutrition body areas resolve to one anatomical selection', () => {
  assert.deepEqual(organPartForBodyArea, {
    heart: 'heart',
    teeth: 'teeth',
    gut: 'smallIntestine',
    muscles: 'biceps',
    bones: 'femur',
  });
});
