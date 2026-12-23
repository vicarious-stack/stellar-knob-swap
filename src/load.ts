/** Reads a contract interface from a local Wasm file or a deployed Testnet contract. */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { contract, rpc, StrKey } from '@stellar/stellar-sdk';
import type { ContractInterface, Param } from './compare.ts';

export const TESTNET_RPC_URL = 'https://soroban-testnet.stellar.org';

export interface LoadedContract {
  readonly source: string;
  readonly wasmSha256: string;
  readonly functions: ContractInterface;
}

/** Renders the SDK's JSON form of a spec type as compact, unambiguous text. */
export function describeType(type: unknown): string {
  if (typeof type === 'string') return type;
  const [kind, body] = Object.entries(type as Record<string, Record<string, unknown>>)[0]!;
  if (kind === 'udt') return String(body.name);
  if (kind === 'bytes_n') return `bytesN<${String(body.n)}>`;
  return `${kind}<${Object.values(body).flat().map(describeType).join(', ')}>`;
}

export function readInterface(wasm: Uint8Array): ContractInterface {
  const spec = contract.Spec.fromWasm(wasm);
  return new Map(spec.funcs().map((fn) => {
    const params: Param[] = fn.inputs.map((input) => ({
      name: String(input.name),
      type: describeType(input.type.toJSON()),
    }));
    return [String(fn.name), params];
  }));
}

export async function fetchWasm(source: string, rpcUrl = TESTNET_RPC_URL): Promise<Uint8Array> {
  if (!StrKey.isValidContract(source)) return readFile(source);
  const server = new rpc.Server(rpcUrl, { timeout: 15_000 });
  return server.getContractWasmByContractId(source);
}

export async function loadContract(source: string, rpcUrl?: string): Promise<LoadedContract> {
  let wasm: Uint8Array;
  try {
    wasm = await fetchWasm(source, rpcUrl);
    return {
      source,
      wasmSha256: createHash('sha256').update(wasm).digest('hex'),
      functions: readInterface(wasm),
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : JSON.stringify(error);
    throw new Error(`Could not read a contract interface from ${source}: ${reason}`);
  }
}
