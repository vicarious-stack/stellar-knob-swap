/** Pure comparison of two contract interfaces. No I/O, no SDK. */

export interface Param {
  readonly name: string;
  /** Canonical rendering of the Soroban spec type, e.g. `u32` or `vec<address>`. */
  readonly type: string;
}

export type ContractInterface = ReadonlyMap<string, readonly Param[]>;

/** One argument slot where a caller using the old order hands a value to a different argument. */
export interface Misfire {
  readonly position: number;
  readonly meant: string;
  readonly receivedBy: string;
}

export type Status = 'unchanged' | 'reordered' | 'unmatched' | 'added' | 'removed';

export interface FunctionReport {
  readonly name: string;
  readonly status: Status;
  readonly before: readonly Param[] | null;
  readonly after: readonly Param[] | null;
  /** Pairs of same-type arguments whose names traded positions. */
  readonly swaps: readonly (readonly [string, string])[];
  /** Where old values land on a different, pre-existing argument. */
  readonly misfires: readonly Misfire[];
  /** True when the old positional call still type-checks and at least one value misfires. */
  readonly silent: boolean;
  /** Names that cannot be paired: missing on the other side, or paired with a new type. */
  readonly unmatchedBefore: readonly string[];
  readonly unmatchedAfter: readonly string[];
}

function unpaired(from: readonly Param[], to: readonly Param[]): string[] {
  return from
    .filter((param) => !to.some((other) => other.name === param.name && other.type === param.type))
    .map((param) => param.name);
}

function findSwaps(before: readonly Param[], after: readonly Param[]): [string, string][] {
  const swaps: [string, string][] = [];
  before.forEach((first, i) => {
    before.forEach((second, j) => {
      if (j <= i || first.type !== second.type) return;
      const there = after[j];
      const back = after[i];
      if (there?.name === first.name && there.type === first.type
        && back?.name === second.name && back.type === second.type) {
        swaps.push([first.name, second.name]);
      }
    });
  });
  return swaps;
}

function findMisfires(before: readonly Param[], after: readonly Param[]): Misfire[] {
  return before.flatMap((old, position) => {
    const now = after[position];
    if (!now || now.name === old.name || now.type !== old.type) return [];
    const existedElsewhere = before.some((param) => param.name === now.name);
    return existedElsewhere ? [{ position, meant: old.name, receivedBy: now.name }] : [];
  });
}

function compareFunction(
  name: string,
  before: readonly Param[] | undefined,
  after: readonly Param[] | undefined,
): FunctionReport {
  if (!before || !after) {
    return {
      name,
      status: before ? 'removed' : 'added',
      before: before ?? null,
      after: after ?? null,
      swaps: [],
      misfires: [],
      silent: false,
      unmatchedBefore: [],
      unmatchedAfter: [],
    };
  }

  const unmatchedBefore = unpaired(before, after);
  const unmatchedAfter = unpaired(after, before);
  const sameOrder = before.every((param, i) => after[i]?.name === param.name);
  const status: Status = unmatchedBefore.length > 0 || unmatchedAfter.length > 0
    ? 'unmatched'
    : sameOrder ? 'unchanged' : 'reordered';
  const misfires = findMisfires(before, after);
  const oldCallStillDecodes = before.length === after.length
    && before.every((param, i) => after[i]?.type === param.type);

  return {
    name,
    status,
    before,
    after,
    swaps: findSwaps(before, after),
    misfires,
    silent: oldCallStillDecodes && misfires.length > 0,
    unmatchedBefore,
    unmatchedAfter,
  };
}

export function compareInterfaces(
  before: ContractInterface,
  after: ContractInterface,
): FunctionReport[] {
  const names = [...new Set([...before.keys(), ...after.keys()])].sort();
  return names.map((name) => compareFunction(name, before.get(name), after.get(name)));
}

/**
 * Reorders an old positional argument list so each value reaches the argument it was meant for.
 * Returns null unless every argument pairs by name and type: a renamed argument is never guessed.
 */
export function reorderArguments<T>(report: FunctionReport, values: readonly T[]): T[] | null {
  const { before, after, status } = report;
  if (!before || !after || (status !== 'unchanged' && status !== 'reordered')) return null;
  if (values.length !== before.length) {
    throw new Error(`${report.name} took ${before.length} arguments, got ${values.length}`);
  }
  return after.map((param) => values[before.findIndex((old) => old.name === param.name)] as T);
}
