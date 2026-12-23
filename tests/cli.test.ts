import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { describeType, loadContract } from '../src/load.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = ['--before', 'fixtures/before.wasm', '--after', 'fixtures/after.wasm'];
const run = (...args: string[]) => spawnSync(
  process.execPath,
  ['--experimental-strip-types', 'src/cli.ts', ...args],
  { cwd: root, encoding: 'utf8' },
);

test('reads argument names and types from compiled contract Wasm', async () => {
  const { functions } = await loadContract(`${root}/fixtures/after.wasm`);
  assert.deepEqual(functions.get('set_band'), [
    { name: 'ceiling', type: 'u32' }, { name: 'floor', type: 'u32' },
  ]);
});

test('renders nested spec types', () => {
  assert.equal(describeType({ map: { key_type: 'address', value_type: { vec: { element_type: { bytes_n: { n: 32 } } } } } }),
    'map<address, vec<bytesN<32>>>');
  assert.equal(describeType({ tuple: { value_types: ['u32', { udt: { name: 'Band' } }] } }), 'tuple<u32, Band>');
});

test('exits 1 on a silent swap and rewrites the positional list', () => {
  const result = run(...fixtures, '--args', 'set_band=[2,9]');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /SILENT SWAP\s+set_band/);
  assert.match(result.stdout, /\[2,9\]\s+->\s+\[9,2\]/);
  assert.match(result.stdout, /UNMATCHED\s+tip/);
  assert.match(result.stdout, /UNCHANGED\s+width/);
});

test('--report-only and identical interfaces exit 0', () => {
  assert.equal(run(...fixtures, '--report-only').status, 0);
  assert.equal(run('--before', 'fixtures/after.wasm', '--after', 'fixtures/after.wasm').status, 0);
});

test('--json reports no positional list for a renamed function', () => {
  const result = run(...fixtures, '--json', '--args', 'tip=[2,9]');
  assert.deepEqual(JSON.parse(result.stdout).positionalLists, {});
  assert.match(result.stderr, /No positional list for tip/);
});

test('bad input exits 2 with a reason', () => {
  for (const args of [
    ['--before', 'fixtures/before.wasm'],
    ['--before', 'missing.wasm', '--after', 'fixtures/after.wasm'],
    ['--before', 'package.json', '--after', 'fixtures/after.wasm'],
    [...fixtures, '--args', 'set_band=2,9'],
    [...fixtures, '--args', 'nope=[1]'],
  ]) {
    const result = run(...args);
    assert.equal(result.status, 2, args.join(' '));
    assert.notEqual(result.stderr.trim(), '');
  }
});
