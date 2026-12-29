import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sample,
  validBarcode,
  heightCm,
  heightParts,
  heightOptions,
  reportPeriods,
} from './index.mjs';

test('profile units and report periods stay consistent across clients', () => {
  assert.equal(heightCm(5, 11), 180.34);
  assert.equal(heightOptions(true, 165.2).find((h) => h.cm === 165.2).cm, 165.2);
  assert.equal(heightOptions(true).find((h) => h.label === '5 ft 11 in').cm, 180.34);
  assert.equal(heightOptions(false, 180.34).find((h) => h.cm === 180.34).label, '180.34 cm');
  assert.deepEqual(heightParts(182.8), { feet: 6, inches: 0 });
  assert.deepEqual(heightParts(heightCm(5, 7)), { feet: 5, inches: 7 });
  assert.deepEqual(reportPeriods, ['daily', 'weekly', 'monthly', 'quarterly']);
});

test('validates all supported GTIN lengths, leading zeros and checksum', () => {
  for (const valid of ['96385074', '036000291452', sample.barcode, '00012345600012']) {
    assert.equal(validBarcode(valid), true, valid);
  }
  for (const invalid of ['96385075', '36000291452', '00012345600013', ' 96385074']) {
    assert.equal(validBarcode(invalid), false, invalid);
  }
});
