/**
 * Re-checks docs/proof/testnet-proof.json against public Testnet. Needs no wallet or key.
 * Transactions are read from Horizon, which keeps them long after RPC drops their receipts.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import {
  Account, Address, BASE_FEE, Contract, Networks, rpc, scValToNative, TransactionBuilder, xdr,
} from '@stellar/stellar-sdk';
import { compareInterfaces, reorderArguments } from '../src/compare.ts';
import { loadContract, TESTNET_RPC_URL } from '../src/load.ts';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const root = new URL('../', import.meta.url);
const proof = JSON.parse(await readFile(new URL('docs/proof/testnet-proof.json', root), 'utf8'));
const server = new rpc.Server(TESTNET_RPC_URL, { timeout: 15_000 });
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const pass = (message) => console.log(`PASS  ${message}`);

/** Fetches a transaction and confirms who sent it and what value the network says it returned. */
async function checkTransaction(hash, returnValue) {
  const response = await fetch(`${HORIZON_URL}/transactions/${hash}`, { signal: AbortSignal.timeout(15_000) });
  assert.equal(response.status, 200, `Horizon has no transaction ${hash} (was Testnet reset?)`);
  const record = await response.json();
  assert.equal(record.successful, true);
  const envelope = TransactionBuilder.fromXDR(record.envelope_xdr, Networks.TESTNET);
  assert.equal(Buffer.from(envelope.hash()).toString('hex'), hash);
  assert.equal(envelope.source, proof.sourceAccount);
  // The on-chain result commits to sha256(return value + events). These calls emit no events.
  const expected = sha256(new xdr.InvokeHostFunctionSuccessPreImage({ returnValue, events: [] }).toXDR());
  const result = xdr.TransactionResult.fromXDR(record.result_xdr, 'base64').toJSON();
  assert.equal(result.result.tx_success[0].op_inner.invoke_host_function.success, expected);
  return envelope;
}

const live = {};
for (const [name, entry] of Object.entries(proof.contracts)) {
  live[name] = await loadContract(entry.contractId);
  assert.equal(live[name].wasmSha256, entry.wasmSha256, `${name}: deployed Wasm differs`);
  assert.equal(sha256(await readFile(new URL(`fixtures/${name}.wasm`, root))), entry.wasmSha256);
  await checkTransaction(entry.deployTransaction,
    xdr.ScVal.scvAddress(new Address(entry.contractId).toScAddress()));
  pass(`${name}: ${entry.contractId} runs fixtures/${name}.wasm and was created by the recorded transaction`);
}

const reports = compareInterfaces(live.before.functions, live.after.functions);
const byName = Object.fromEntries(reports.map((report) => [report.name, report]));
assert.equal(byName.set_band.silent, true);
assert.deepEqual(reorderArguments(byName.set_band, [2, 9]), [9, 2]);
assert.equal(byName.tip.status, 'unmatched');
assert.equal(reorderArguments(byName.tip, [2, 9]), null);
assert.equal(byName.width.status, 'unchanged');
pass('live interfaces: set_band silently swapped, tip unmatched, width unchanged');

for (const call of proof.positionalCalls) {
  const { contractId } = proof.contracts[call.contract];
  const args = call.args.map((value) => xdr.ScVal.scvU32(value));
  const operation = new Contract(contractId).call('set_band', ...args);
  const transaction = new TransactionBuilder(new Account(proof.sourceAccount, '0'), {
    fee: BASE_FEE, networkPassphrase: Networks.TESTNET,
  }).addOperation(operation).setTimeout(30).build();
  const simulation = await server.simulateTransaction(transaction);
  assert(rpc.Api.isSimulationSuccess(simulation), `simulation failed for ${call.what}`);
  assert.deepEqual(scValToNative(simulation.result.retval), call.returns);

  const sent = await checkTransaction(call.transaction, simulation.result.retval);
  assert.equal(sent.operations.length, 1);
  const invoked = sent.operations[0].func.toXDR('base64');
  assert.equal(invoked, operation.body.invokeHostFunctionOp.hostFunction.toXDR('base64'));
  pass(`${call.what}: set_band(${call.args}) on ${call.contract} -> ${JSON.stringify(call.returns)}`);
}
console.log('All Testnet evidence verified.');
