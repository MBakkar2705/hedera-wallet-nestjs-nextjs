// Run once, from backend/:
//   node --env-file=.env scripts/create-vault-operator.mjs <HBAR>
// Creates the operator key in Vault and a testnet account that uses it,
// paid by the old operator of .env. Then checks that Hedera accepts
// the signatures of Vault.
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import {
  AccountCreateTransaction,
  AccountInfoQuery,
  Client,
  Hbar,
  PublicKey,
  TransferTransaction,
} from '@hashgraph/sdk';

const VAULT_ADDR = process.env.VAULT_ADDR ?? 'http://127.0.0.1:8200';
const KEY_PATH = 'transit/keys/hedera-operator';
const SIGN_PATH = 'transit/sign/hedera-operator';

const { HEDERA_ACCOUNT_ID: oldId, HEDERA_PRIVATE_KEY: oldKey } = process.env;
const amount = Number(process.argv[2]);
if (!oldId || !oldKey) throw new Error('The old operator is missing in .env');
if (!(amount > 0)) throw new Error('Give the HBAR of the new account');

// The token is typed, not shown and not saved.
process.stdout.write('Vault token (hidden): ');
const silent = new Writable({ write: (chunk, encoding, done) => done() });
const input = createInterface({ input: process.stdin, output: silent, terminal: true });
const token = (await input.question('')).trim();
input.close();
process.stdout.write('\n');

async function vault(method, path, body) {
  const response = await fetch(`${VAULT_ADDR}/v1/${path}`, {
    method,
    headers: { 'X-Vault-Token': token, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (response.status === 404 && method === 'GET') return undefined;
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Vault ${method} ${path}: ${response.status} ${text}`);
  }
  return text ? JSON.parse(text).data : undefined;
}

const mounts = await vault('GET', 'sys/mounts');
if (!mounts['transit/']) {
  await vault('POST', 'sys/mounts/transit', { type: 'transit' });
}
if (!(await vault('GET', KEY_PATH))) {
  await vault('POST', KEY_PATH, { type: 'ed25519' });
}
const key = await vault('GET', KEY_PATH);
if (key.type !== 'ed25519') throw new Error(`Wrong key type: ${key.type}`);
const raw = Buffer.from(key.keys[key.latest_version].public_key, 'base64');
if (raw.length !== 32) throw new Error('Unexpected public key format');
const publicKey = PublicKey.fromBytesED25519(raw);

let signatures = 0;
async function sign(bytes) {
  signatures += 1;
  const data = await vault('POST', SIGN_PATH, {
    input: Buffer.from(bytes).toString('base64'),
  });
  // The answer is "vault:v1:<signature in base64>".
  return new Uint8Array(Buffer.from(data.signature.split(':')[2], 'base64'));
}

const oldClient = Client.forTestnet().setOperator(oldId, oldKey);
const creation = await new AccountCreateTransaction()
  .setKeyWithoutAlias(publicKey)
  .setInitialBalance(new Hbar(amount))
  .execute(oldClient);
const newId = (await creation.getReceipt(oldClient)).accountId.toString();
console.log(`New account: ${newId}`);

const client = Client.forTestnet().setOperatorWith(newId, publicKey, sign);
const transfer = await new TransferTransaction()
  .addHbarTransfer(newId, Hbar.fromTinybars(-1))
  .addHbarTransfer(oldId, Hbar.fromTinybars(1))
  .execute(client);
const { status } = await transfer.getReceipt(client);
console.log(`Transfer: ${status}, signatures asked: ${signatures}`);

signatures = 0;
const info = await new AccountInfoQuery().setAccountId(newId).execute(client);
console.log(`Paid query: ${info.balance}, signatures asked: ${signatures}`);

console.log('Put these two lines in backend/.env, in place of the old operator,');
console.log('and remove HEDERA_PRIVATE_KEY:');
console.log(`HEDERA_ACCOUNT_ID=${newId}`);
console.log(`HEDERA_PUBLIC_KEY=${raw.toString('base64')}`);

client.close();
oldClient.close();
