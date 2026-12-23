> **Historical record, not the current state.** This report describes an earlier attempt whose source was lost. The code in this repository is a separate, later build; see the [README](../../README.md).

# P07 · Knob Swap · Stop report

## Status

**FAILED, not timed out.** The original P07 Git history and its audit inputs were not recovered after the cloud workspace interruption. A Step 2 conformance pass cannot be verified or rerun from an exact build.

This is a new evidence-only report commit. It is not the old P07 repository, a replacement for its source, or a clean retrospective audit.

## Clock and time by step

Limit: 3 hours active per project. The historical start and stop timestamps, step and task durations, and exact consumed active time were in the missing runsheet. The retained lead checkpoint reports about **1h37m30s cumulatively before Step 2**; Step 2 work happened after that, so it is not the total. The clock is not reset and unused time cannot be inferred. The build audit reported deviations around 2026-12-22 01:51 UTC; the preview limit interrupted lead execution around 01:54 UTC. Those are observations, not verified task timestamps. Wait and limit downtime are excluded from measured active work; the new documentation episode is timed separately in the companion Timing table.

| Step | Started (UTC) | Ended (UTC) | Active duration | Retries |
|---|---|---|---|---|
| 0a resource pack reuse | Unknown | Unknown | Not separately known | Unknown |
| 0 Idea Forge | Unknown | Unknown | Not separately known | Unknown |
| 1 architect | Unknown | Unknown | Not separately known; Steps through 1 about 1h37m30s total | Unknown |
| 2 build and first audit | Unknown | No verified close; deviations reported around 01:51 | Unknown in addition to Steps through 1 | No verified correction or re-audit after the deviations |
| §12 evidence-only recovery report | See companion Timing table | See companion Timing table | Measured separately from original work | 0 |

## Where the time went

- Through Step 1: approximately 1h37m30s active in the retained checkpoint, with independent Step 0 and Step 1 passes reported. A narrower time split cannot be verified.
- Step 2: six task commits, 9/9 tests, an offline restore and an emitted HTML harness replay were reported; the raw gate outputs and timings were not recovered.
- After the first Step 2 audit returned DEVIATIONS, the platform preview limit interrupted the episode. The original project directory is absent from the reattached managed workspace. Campaign recovery did not find the exact P07 bundles or packet in the saved file catalog, the six recovered project packets, or the authorized desktop's campaign folder. Those inspections could not establish a complete checkout. No new build or correction was attempted without the source.

## Exact stop reason

The canonical Step 2 frozen main is known by commit ID, not as a recoverable Git object in this workspace. Neither the original runsheet, bundle, exact portable archive nor the unmerged audit patch is available. LEAD DOCTRINE §3 and the guide's Boot checklist require the committed baton; §0g and the guide's Step 2 verification require the actual gates and independent conformance. Prior runner notes can identify what to restore, not prove the gates. Creating a replacement project commit and calling it the same history would violate those requirements.

## Kit conformance

Exact kit SHA-256: `078fe5210408eec74dc3e538accedeb1aca71a431106fc46a57fb4318461ddb8`. The separate runsheet gives the §3 boot receipts for this recovery episode.

- Historical reports: Step 0 PASS, Step 1 PASS, Step 2 DEVIATIONS. No Step 2 audit pass was observed or granted; there are no verified Step 2 deviation fixes after its first audit.
- Reported frozen Step 2 audit main: `07591b8d71d8bf1bcecddf7ce584f3dd17212ab8`.
- Reported Step 1 main: `6ab874029518756aa1aaeef3b7101d7a5277a5bb`; corresponding expected bundle SHA-256 `a215fcb8d56ec0c3229feba5812c9b210c7aa751116e4b736658b53f0f3b7172`. This is a retained historical checksum, not a checksum recomputed from restored bytes.
- Audit patch was reported to have changed only `.audit-step2.md`, commit `cd1aa98280ea1e6d98e44ec86acb766520193fa6` and patch SHA-256 `474e28f927d41a3a54e507eeef48a09b30b68b1f30d69351438e2e773223df16`; neither was recovered.
- Four outstanding deviations, based on the retained auditor handoff:
  1. Reconcile the Step 1 checksum with the exact parent bundle (LEAD DOCTRINE §0g; invocation §On every lead return).
  2. Establish actual concurrent worker peaks versus the granted quota (LEAD DOCTRINE §6; invocation §Worker quotas).
  3. Commit task start/end and stage evidence from actual outputs (LEAD DOCTRINE §§0b, 0g, 3.5; orchestrator `SKILL.md` §The build loop).
  4. Record the actual dated reads of both linked handoff sources; perform the reads if necessary and date them when done (LEAD DOCTRINE §§0a–b, 0g). No retroactive receipt.
- KIT-SILENT: The §12 report and guide runsheet are committed locally in a separate evidence-only history because no original repository is available for the required update. No original campaign contract, tollgate, plan, manifest, test evidence or PASS stamp was recreated.
- No product-step audit was due for the §12 stop episode (LEAD DOCTRINE §6).

## Done versus left

Prior work was reported to show same-type ABI argument names changing positional slots: the synthetic example `[2,9]` becomes `[9,2]`, while replacement names stay unmatched and neither positional list is produced. This was previously exercised against the Stellar SDK and emitted HTML in a Node DOM harness, not a headed browser. The code, outputs and portable archive are not verified in hand; no runnable product is delivered here. No publication, deployment, signing, chain write, recording or submission was part of this episode.

## To finish it

**START AT: build, Step 2 audit correction, only after the original canonical artifacts are restored.** Recover the exact Step 1 bundle, frozen Step 2 bundle and audit evidence; verify the hashes where known, `git bundle verify`, exact `main`, and the committed history and runsheet. Reconcile the four deviations with contemporaneous evidence (flag any unavailable record instead of backdating), then rerun the clean offline, emitted artifact, and money-shot gates and obtain a fresh independent Step 2 PASS under the original cap. If only an earlier exact baton is found, resume at the first unverified gate in that baton. An evidence-only bundle is not a product source and must not be pushed as the product. Preserve the local checkpoint after every real lead return.
