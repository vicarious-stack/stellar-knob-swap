/** knob-swap: exit 0 = no silent swap, 1 = silent swap found, 2 = could not compare. */
import { parseArgs } from 'node:util';
import { compareInterfaces, reorderArguments, type FunctionReport } from './compare.ts';
import { loadContract } from './load.ts';
import { renderReport, type PositionalRemap } from './report.ts';

const USAGE = `Usage: knob-swap --before <wasm file | Testnet contract ID> --after <wasm file | contract ID>

  --args name=[...]  Rewrite an old positional argument list for function "name" (JSON array, repeatable)
  --json             Print machine-readable output
  --report-only      Exit 0 even when a silent swap is found
  --help             Show this text

STELLAR_RPC_URL overrides the Testnet RPC endpoint used for contract IDs.`;

function buildRemaps(
  reports: readonly FunctionReport[],
  requests: readonly string[],
): Map<string, PositionalRemap> {
  const remaps = new Map<string, PositionalRemap>();
  for (const request of requests) {
    const split = request.indexOf('=');
    const name = request.slice(0, split);
    let values: unknown;
    try {
      values = JSON.parse(request.slice(split + 1));
    } catch {
      values = undefined;
    }
    if (split < 1 || !Array.isArray(values)) throw new Error(`--args expects name=[...], got "${request}"`);
    const report = reports.find((candidate) => candidate.name === name);
    if (!report) throw new Error(`--args names "${name}", which neither contract exports`);
    const after = reorderArguments(report, values);
    if (after) remaps.set(name, { before: values, after });
    else process.stderr.write(`No positional list for ${name}: its arguments cannot all be matched.\n`);
  }
  return remaps;
}

async function main(argv: readonly string[]): Promise<number> {
  const { values } = parseArgs({
    args: [...argv],
    options: {
      before: { type: 'string' },
      after: { type: 'string' },
      args: { type: 'string', multiple: true },
      json: { type: 'boolean' },
      'report-only': { type: 'boolean' },
      help: { type: 'boolean' },
    },
  });
  if (values.help) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (!values.before || !values.after) throw new Error(`Both --before and --after are required.\n\n${USAGE}`);

  const rpcUrl = process.env.STELLAR_RPC_URL;
  const [before, after] = await Promise.all([
    loadContract(values.before, rpcUrl),
    loadContract(values.after, rpcUrl),
  ]);
  const reports = compareInterfaces(before.functions, after.functions);
  const remaps = buildRemaps(reports, values.args ?? []);

  if (values.json) {
    const side = ({ source, wasmSha256 }: typeof before) => ({ source, wasmSha256 });
    process.stdout.write(`${JSON.stringify({
      before: side(before),
      after: side(after),
      functions: reports,
      positionalLists: Object.fromEntries(remaps),
    }, null, 2)}\n`);
  } else {
    process.stdout.write(`before  ${before.source}\nafter   ${after.source}\n\n${renderReport(reports, remaps)}\n`);
  }
  return !values['report-only'] && reports.some((report) => report.silent) ? 1 : 0;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 2;
}
