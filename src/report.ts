/** Plain-text rendering of a comparison. */
import type { FunctionReport, Param } from './compare.ts';

export interface PositionalRemap {
  readonly before: readonly unknown[];
  readonly after: readonly unknown[];
}

const signature = (params: readonly Param[]): string =>
  `(${params.map((param) => `${param.name}: ${param.type}`).join(', ')})`;

function label(report: FunctionReport): string {
  if (report.silent) return 'SILENT SWAP';
  return report.status.toUpperCase();
}

function explain(report: FunctionReport): string[] {
  const lines: string[] = [];
  for (const [first, second] of report.swaps) {
    lines.push(`${first} and ${second} traded positions and have the same type.`);
  }
  if (report.silent) {
    lines.push('A caller still sending the old order is accepted, but:');
    for (const miss of report.misfires) {
      lines.push(`  argument ${miss.position + 1}: the ${miss.meant} value arrives as ${miss.receivedBy}`);
    }
  } else if (report.status === 'reordered') {
    lines.push('Arguments moved. A call in the old order no longer matches the types.');
  }
  if (report.status === 'unmatched') {
    const names = (list: readonly string[]) => (list.length ? list.join(', ') : 'nothing');
    lines.push(`Not matched by name and type: ${names(report.unmatchedBefore)} -> ${names(report.unmatchedAfter)}.`);
    lines.push('No positional list is produced. Review this function by hand.');
  }
  return lines;
}

export function renderReport(
  reports: readonly FunctionReport[],
  remaps: ReadonlyMap<string, PositionalRemap>,
): string {
  const blocks = reports.map((report) => {
    const lines = [`${label(report).padEnd(12)} ${report.name}`];
    if (report.status !== 'unchanged') {
      if (report.before) lines.push(`  before ${signature(report.before)}`);
      if (report.after) lines.push(`  after  ${signature(report.after)}`);
      lines.push(...explain(report).map((line) => `  ${line}`));
    }
    const remap = remaps.get(report.name);
    if (remap) {
      lines.push(`  positional list  ${JSON.stringify(remap.before)}  ->  ${JSON.stringify(remap.after)}`);
    }
    return lines.join('\n');
  });

  const silent = reports.filter((report) => report.silent).length;
  const unmatched = reports.filter((report) => report.status === 'unmatched').length;
  const summary = `${reports.length} functions compared: ${silent} silent swap(s), ${unmatched} unmatched.`;
  return [...blocks, summary].join('\n\n');
}
