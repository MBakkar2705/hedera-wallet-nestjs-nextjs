import { Client, PublicKey } from '@hashgraph/sdk';
import { createVaultSigner } from './vault-signer';

const DEFAULT_VAULT_ADDR = 'http://127.0.0.1:8200';
const PUBLIC_KEY_LENGTH = 32;

// Builds the Hedera client of the operator account: the account that pays for
// the transactions and queries the backend sends on its own.
// The private key of this account stays in Vault: the backend only knows the
// public key, and asks Vault for each signature.
// The application stops at startup, with a clear message, if a variable is missing.
export function createHederaClient(): Client {
  const accountId = process.env.HEDERA_ACCOUNT_ID;
  const publicKey = process.env.HEDERA_PUBLIC_KEY;
  const roleId = process.env.VAULT_ROLE_ID;
  const secretId = process.env.VAULT_SECRET_ID;

  if (!accountId || !publicKey || !roleId || !secretId) {
    const missing = Object.entries({
      HEDERA_ACCOUNT_ID: accountId,
      HEDERA_PUBLIC_KEY: publicKey,
      VAULT_ROLE_ID: roleId,
      VAULT_SECRET_ID: secretId,
    })
      .filter(([, value]) => !value)
      .map(([name]) => name);
    throw new Error(`Missing environment variable(s): ${missing.join(', ')}`);
  }

  const publicKeyBytes = Buffer.from(publicKey, 'base64');
  if (publicKeyBytes.length !== PUBLIC_KEY_LENGTH) {
    throw new Error('HEDERA_PUBLIC_KEY is not an Ed25519 public key in base64');
  }

  const sign = createVaultSigner({
    address: process.env.VAULT_ADDR || DEFAULT_VAULT_ADDR,
    roleId,
    secretId,
  });

  return Client.forTestnet().setOperatorWith(
    accountId,
    PublicKey.fromBytesED25519(publicKeyBytes),
    sign,
  );
}
