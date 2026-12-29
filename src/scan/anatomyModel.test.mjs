import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { anatomyModelAliases, anatomyNameMatches } from './anatomyModel.ts';

const directory = new URL('../../assets/anatomy/', import.meta.url);
const nodeNames = readdirSync(directory)
  .filter((file) => file.endsWith('.glb'))
  .flatMap((file) => {
    const buffer = readFileSync(new URL(file, directory));
    const jsonLength = buffer.readUInt32LE(12);
    const json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
    return json.nodes.map((node) => node.name).filter(Boolean);
  });

test('each current organ selection maps to a separately named bundled 3D mesh', () => {
  assert.equal(Object.keys(anatomyModelAliases).length, 14);
  for (const part of Object.keys(anatomyModelAliases)) {
    assert.ok(
      nodeNames.some((name) => anatomyNameMatches(part, name)),
      `${part} should match a named mesh in the bundled GLB files`,
    );
  }
});
