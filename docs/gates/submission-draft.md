# Knob Swap: Full Orbit submission draft

Paste into DoraHacks. The entrant reviews team details and presses Submit.

| Field | Value |
| --- | --- |
| Project | Knob Swap |
| One-line summary | Catches Soroban contract upgrades where two same-type arguments silently trade places. |
| Event and track | Stellar Hacks: Full Orbit, open pool |
| Source | https://github.com/vicarious-stack/stellar-knob-swap |
| Stack | TypeScript, Stellar JavaScript SDK 17.4.0, Soroban SDK 30, Node |
| Run instructions | Node 22.12+. `npm ci` then `npm run demo`. Live check: `npm run verify:testnet`. No environment variables needed. |
| Demo video | [Captioned demo video](https://github.com/vicarious-stack/stellar-knob-swap/releases/tag/demo-walkthrough) |

## Description

Upgrade a Soroban contract from `set_band(floor, ceiling)` to `set_band(ceiling, floor)` and every caller that passes arguments by position keeps working, with the values exchanged. Both are `u32`, so nothing rejects the call.

Knob Swap is a command-line check for contract developers and reviewers. It reads the old and new interfaces from Wasm files or Testnet contract IDs, pairs arguments by name, flags silent swaps and rotations, and rewrites an old positional list such as [2, 9] to [9, 2]. When a name was replaced it says so and produces no list instead of guessing. It exits non-zero on a silent swap, so it can gate an upgrade.

Two project-owned Testnet contracts show the problem on-chain: the same positional call succeeds on both and means the opposite on the second, and the rewritten list restores the meaning. `npm run verify:testnet` re-checks this.

Limits: it compares argument names, order and declared types only. It does not detect behaviour changes or find affected callers. The Stellar CLI passes arguments by name and is not affected.

This is a new build made during the event, with AI assistance.

## Links

- Contract (before): https://lab.stellar.org/r/testnet/contract/CDPG5MWDEEU5QAW23LCY6PECXFYKHPOA5F7N5TBZK5BCA3LFIHNGSRFA
- Contract (after): https://lab.stellar.org/r/testnet/contract/CDYUY6BSPL2TGWGPYTFVGASGWVCF2MDD2JEX4D4PYGRSLUXI54N4WJRP
- Old call, original contract: https://stellar.expert/explorer/testnet/tx/2ee109e71c4c1f32b51203584a7591f9242b07a4704c1757353b5fb9495a8723
- Old call, upgraded contract (values exchanged): https://stellar.expert/explorer/testnet/tx/a3a68c39b9039022bc27a75e1cf4af6d91cde6f453ba0bcce79d7828bfcc1909
- Rewritten call, upgraded contract: https://stellar.expert/explorer/testnet/tx/01130d1b678aaf3144b0ae207f414315f53cdd26b5e3be28da3a1d2b5229596f
