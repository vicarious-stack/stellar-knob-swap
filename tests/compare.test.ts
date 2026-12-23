import assert from 'node:assert/strict';
import test from 'node:test';
import { compareInterfaces, reorderArguments, type Param } from '../src/compare.ts';

const params = (text: string): Param[] => text.split(',').filter(Boolean).map((item) => {
  const [name = '', type = ''] = item.trim().split(':');
  return { name, type };
});

const one = (before: string, after: string) =>
  compareInterfaces(new Map([['f', params(before)]]), new Map([['f', params(after)]]))[0]!;

test('two same-type names trading positions is a silent swap and [2,9] becomes [9,2]', () => {
  const report = one('floor:u32, ceiling:u32', 'ceiling:u32, floor:u32');
  assert.equal(report.status, 'reordered');
  assert.equal(report.silent, true);
  assert.deepEqual(report.swaps, [['floor', 'ceiling']]);
  assert.deepEqual(report.misfires[0], { position: 0, meant: 'floor', receivedBy: 'ceiling' });
  assert.deepEqual(reorderArguments(report, [2, 9]), [9, 2]);
});

test('replaced names stay unmatched and get no positional list', () => {
  const report = one('base:u32, bonus:u32', 'amount:u32, extra:u32');
  assert.equal(report.status, 'unmatched');
  assert.equal(report.silent, false);
  assert.deepEqual(report.swaps, []);
  assert.deepEqual(report.unmatchedBefore, ['base', 'bonus']);
  assert.deepEqual(report.unmatchedAfter, ['amount', 'extra']);
  assert.equal(reorderArguments(report, [2, 9]), null);
});

test('a swap next to a rename is still flagged, without a positional list', () => {
  const report = one('a:u32, b:u32, c:u32', 'b:u32, a:u32, d:u32');
  assert.equal(report.status, 'unmatched');
  assert.equal(report.silent, true);
  assert.deepEqual(report.swaps, [['a', 'b']]);
  assert.equal(reorderArguments(report, [1, 2, 3]), null);
});

test('a three-way rotation is silent even though no single pair swapped', () => {
  const report = one('a:u32, b:u32, c:u32', 'c:u32, a:u32, b:u32');
  assert.equal(report.silent, true);
  assert.deepEqual(report.swaps, []);
  assert.deepEqual(reorderArguments(report, [1, 2, 3]), [3, 1, 2]);
});

test('moving arguments of different types is reported but is not silent', () => {
  const report = one('owner:address, amount:i128', 'amount:i128, owner:address');
  assert.equal(report.status, 'reordered');
  assert.equal(report.silent, false);
  assert.deepEqual(report.swaps, []);
});

test('a changed type or arity never produces a positional list', () => {
  for (const report of [one('a:u32, b:u32', 'b:u32, a:u64'), one('a:u32, b:u32', 'b:u32, a:u32, c:u32')]) {
    assert.equal(report.status, 'unmatched');
    assert.equal(report.silent, false);
    assert.equal(reorderArguments(report, [1, 2]), null);
  }
});

test('unchanged, added and removed functions', () => {
  const reports = compareInterfaces(
    new Map([['same', params('a:u32')], ['gone', params('')]]),
    new Map([['same', params('a:u32')], ['fresh', params('')]]),
  );
  assert.deepEqual(reports.map((r) => [r.name, r.status]), [
    ['fresh', 'added'], ['gone', 'removed'], ['same', 'unchanged'],
  ]);
});

test('the argument count must match the old interface', () => {
  assert.throws(() => reorderArguments(one('a:u32, b:u32', 'b:u32, a:u32'), [1]), /took 2 arguments, got 1/);
});
