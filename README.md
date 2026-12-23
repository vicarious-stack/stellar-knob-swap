# Knob Swap

Finds Soroban contract arguments that traded places between two versions of an interface.

A contract can be upgraded in place. If version 1 is `set_band(floor: u32, ceiling: u32)` and version 2 is `set_band(ceiling: u32, floor: u32)`, a caller that passes arguments by position keeps sending `[2, 9]`. The call still succeeds. It now means floor 9 and ceiling 2. No type checker or host error catches it.

Knob Swap reads both interfaces from their Wasm, pairs arguments by name, reports the swap, and rewrites the old positional list `[2, 9]` to `[9, 2]`.

[Watch the demo video](https://github.com/vicarious-stack/stellar-knob-swap/releases/tag/demo-walkthrough) (1:56, captioned MP4).

## Who it is for

Developers and reviewers who upgrade a Soroban contract that other code calls **by position**: the JavaScript SDK's `Contract.call`, `invoke_contract` from another contract, or a client generated from the old spec. The Stellar CLI passes arguments by name, so calls made with it are not affected.

## How to run

Needs Node 22.12 or later. No wallet, key or environment variable.

```sh
npm ci
npm run demo
```

`npm run demo` compares the two fixture contracts from the committed Wasm files, with no network access:

```text
SILENT SWAP  set_band
  before (floor: u32, ceiling: u32)
  after  (ceiling: u32, floor: u32)
  floor and ceiling traded positions and have the same type.
  A caller still sending the old order is accepted, but:
    argument 1: the floor value arrives as ceiling
    argument 2: the ceiling value arrives as floor
  positional list  [2,9]  ->  [9,2]

UNMATCHED    tip
  before (base: u32, bonus: u32)
  after  (amount: u32, extra: u32)
  Not matched by name and type: base, bonus -> amount, extra.
  No positional list is produced. Review this function by hand.

UNCHANGED    width

3 functions compared: 1 silent swap(s), 1 unmatched.
```

### Compare your own contracts

Each side is a local `.wasm` file or a deployed Testnet contract ID.

```sh
npm run compare -- --before old.wasm --after new.wasm
npm run compare -- --before CDPG5MWDEEU5QAW23LCY6PECXFYKHPOA5F7N5TBZK5BCA3LFIHNGSRFA --after CDYUY6BSPL2TGWGPYTFVGASGWVCF2MDD2JEX4D4PYGRSLUXI54N4WJRP --args 'set_band=[2,9]'
```

| Option | Meaning |
| --- | --- |
| `--args 'name=[...]'` | Rewrite an old positional list for that function. Repeatable. |
| `--json` | Machine-readable report. |
| `--report-only` | Exit 0 even when a silent swap is found. |

Exit code `0` means no silent swap, `1` means at least one, `2` means the comparison could not run. That makes it usable as a check before an upgrade.

The one optional environment variable is `STELLAR_RPC_URL`, which replaces the default `https://soroban-testnet.stellar.org` when reading contract IDs.

## Live proof on Stellar Testnet

Two project-owned contracts, built from [`contracts/before`](contracts/before/src/lib.rs) and [`contracts/after`](contracts/after/src/lib.rs):

| Version | Contract |
| --- | --- |
| before | [`CDPG5MWDEEU5QAW23LCY6PECXFYKHPOA5F7N5TBZK5BCA3LFIHNGSRFA`](https://lab.stellar.org/r/testnet/contract/CDPG5MWDEEU5QAW23LCY6PECXFYKHPOA5F7N5TBZK5BCA3LFIHNGSRFA) |
| after | [`CDYUY6BSPL2TGWGPYTFVGASGWVCF2MDD2JEX4D4PYGRSLUXI54N4WJRP`](https://lab.stellar.org/r/testnet/contract/CDYUY6BSPL2TGWGPYTFVGASGWVCF2MDD2JEX4D4PYGRSLUXI54N4WJRP) |

Three successful transactions call `set_band` by position:

| Call | Arguments | Contract understood | Transaction |
| --- | --- | --- | --- |
| original caller, before | `[2, 9]` | floor 2, ceiling 9 | [`2ee109e7…`](https://stellar.expert/explorer/testnet/tx/2ee109e71c4c1f32b51203584a7591f9242b07a4704c1757353b5fb9495a8723) |
| same caller, after | `[2, 9]` | **floor 9, ceiling 2** | [`a3a68c39…`](https://stellar.expert/explorer/testnet/tx/a3a68c39b9039022bc27a75e1cf4af6d91cde6f453ba0bcce79d7828bfcc1909) |
| rewritten list, after | `[9, 2]` | floor 2, ceiling 9 | [`01130d1b…`](https://stellar.expert/explorer/testnet/tx/01130d1b678aaf3144b0ae207f414315f53cdd26b5e3be28da3a1d2b5229596f) |

Re-check all of it:

```sh
npm run verify:testnet
```

The command confirms that each deployed contract runs the committed Wasm, compares the live interfaces, simulates the three calls, and checks each recorded transaction on Horizon, including the on-chain hash of its return value. The record is [`docs/proof/testnet-proof.json`](docs/proof/testnet-proof.json). It depends on Testnet history: a Testnet reset would remove the contracts and transactions.

## How it decides

For each function present in both versions, arguments are paired by name and type.

| Result | When |
| --- | --- |
| unchanged | Same names, types and order. |
| reordered | Every argument pairs up, but the order differs. A positional list can be rewritten. |
| unmatched | A name exists on one side only, or changed type. No positional list is produced; the tool does not guess what a new name replaced. |
| added / removed | The function exists on one side only. |

A function is marked **SILENT SWAP** when the old positional call still type-checks and at least one value lands on a different, pre-existing argument. This covers two-way swaps and longer rotations, including next to an unrelated rename.

## Limits

- It reads names, order and declared types. It cannot tell whether a renamed argument kept its meaning, or whether behaviour changed while the signature stayed the same.
- User-defined types are compared by name, not by their fields.
- Function arguments only: return values, events and struct layouts are not compared.
- Contract IDs are looked up on Testnet (or the network behind `STELLAR_RPC_URL`). Built-in asset contracts have no Wasm to read.
- It does not scan calling code to find affected callers.

## Development

```sh
npm ci
npm run check
```

Contract sources need Rust with the `wasm32v1-none` target and the Stellar CLI only if you change them:

```sh
cd contracts
cargo test
stellar contract build
```

Then copy `target/wasm32v1-none/release/knob_before.wasm` and `knob_after.wasm` to `fixtures/before.wasm` and `fixtures/after.wasm`. A rebuild on another machine can produce different bytes from the deployed ones.

Stack: strict TypeScript, Stellar JavaScript SDK 17.4.0, Node's test runner, Soroban SDK 30.

## Project history

This is a new build made on 2026-12-23, during Stellar Hacks: Full Orbit. An earlier attempt at the same concept lost its source code before it could be published; [that report](docs/history/STOP-REPORT.md) is kept as a record and does not describe this code. None of its test results or audits are claimed here. Built with AI assistance.

## License

[MIT](LICENSE)
