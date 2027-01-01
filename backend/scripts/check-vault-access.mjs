// Checks what the badge of the backend may do in Vault. Changes nothing.
// From backend/: node --env-file=.env scripts/check-vault-access.mjs
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const VAULT_ADDR = process.env.VAULT_ADDR ?? 'http://127.0.0.1:8200';
const { VAULT_ROLE_ID: roleId, VAULT_SECRET_ID: secretId } = process.env;
if (!roleId || !secretId) throw new Error('The badge is missing in .env');

function call(method, path, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-Vault-Token'] = token;
  return fetch(`${VAULT_ADDR}/v1/${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
}

const login = await call('POST', 'auth/approle/login', undefined, {
  role_id: roleId,
  secret_id: secretId,
});
if (!login.ok) throw new Error(`Login refused: ${login.status}`);
const badge = (await login.json()).auth.client_token;

console.log('Requests made with the badge:');
const requests = [
  ['read the key', 'GET', 'transit/keys/hedera-operator'],
  ['sign', 'POST', 'transit/sign/hedera-operator', { input: 'dGVzdA==' }],
  ['export the key', 'GET', 'transit/export/signing-key/hedera-operator'],
  ['change its settings', 'POST', 'transit/keys/hedera-operator/config', {}],
  ['list the engines', 'GET', 'sys/mounts'],
];
for (const [name, method, path, body] of requests) {
  const { status } = await call(method, path, badge, body);
  console.log(`  ${name}: ${status}`);
}

// Rotate and delete are not tried. Vault is asked, with the root token,
// what the badge may do on these paths.
process.stdout.write('Vault root token (hidden): ');
const silent = new Writable({ write: (chunk, encoding, done) => done() });
const input = createInterface({ input: process.stdin, output: silent, terminal: true });
const root = (await input.question('')).trim();
input.close();
process.stdout.write('\n');

const paths = [
  'transit/keys/hedera-operator',
  'transit/keys/hedera-operator/rotate',
  'transit/keys/other-key',
];
const answer = await call('POST', 'sys/capabilities', root, { token: badge, paths });
if (!answer.ok) throw new Error(`Vault refused the question: ${answer.status} ${await answer.text()}`);
const { data } = await answer.json();
for (const path of paths) console.log(`  ${path}: ${data[path].join(', ')}`);
