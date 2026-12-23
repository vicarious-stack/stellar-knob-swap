/** Prints an unsigned, simulated Testnet transaction that calls a function by argument position. */
import { BASE_FEE, Contract, Networks, rpc, TransactionBuilder, xdr } from '@stellar/stellar-sdk';

const [contractId, source, method, ...values] = process.argv.slice(2);
if (!values.length) {
  console.error('Usage: node scripts/build-positional-call.mjs <contract> <source G...> <function> <u32>...');
  process.exit(2);
}
const server = new rpc.Server('https://soroban-testnet.stellar.org', { timeout: 15_000 });
const call = new Contract(contractId).call(method, ...values.map((value) => xdr.ScVal.scvU32(Number(value))));
const transaction = new TransactionBuilder(await server.getAccount(source), {
  fee: BASE_FEE,
  networkPassphrase: Networks.TESTNET,
}).addOperation(call).setTimeout(300).build();
console.log((await server.prepareTransaction(transaction)).toXDR());
