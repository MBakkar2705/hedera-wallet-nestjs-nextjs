import { PrivateKey } from '@hashgraph/sdk';
import { createHederaClient } from './hedera-client';
import { createVaultSigner } from './vault-signer';

jest.mock('./vault-signer');

const publicKey = PrivateKey.generateED25519().publicKey;
// The form in which Vault gives a public key: its 32 bytes in base64.
const PUBLIC_KEY = Buffer.from(publicKey.toBytesRaw()).toString('base64');
const NAMES = [
  'HEDERA_ACCOUNT_ID',
  'HEDERA_PUBLIC_KEY',
  'VAULT_ROLE_ID',
  'VAULT_SECRET_ID',
  'VAULT_ADDR',
];

function setAll() {
  process.env.HEDERA_ACCOUNT_ID = '0.0.1';
  process.env.HEDERA_PUBLIC_KEY = PUBLIC_KEY;
  process.env.VAULT_ROLE_ID = 'test-role-id';
  process.env.VAULT_SECRET_ID = 'test-secret-id';
}

describe('createHederaClient()', () => {
  const saved = NAMES.map((name) => [name, process.env[name]] as const);

  beforeEach(() => {
    for (const name of NAMES) delete process.env[name];
    jest.mocked(createVaultSigner).mockClear();
  });

  afterAll(() => {
    for (const [name, value] of saved) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  });

  it('names every variable when all are absent', () => {
    expect(() => createHederaClient()).toThrow(
      'Missing environment variable(s): HEDERA_ACCOUNT_ID, HEDERA_PUBLIC_KEY, VAULT_ROLE_ID, VAULT_SECRET_ID',
    );
  });

  it('names only the variable that is absent', () => {
    setAll();
    delete process.env.VAULT_SECRET_ID;
    expect(() => createHederaClient()).toThrow(
      /^Missing environment variable\(s\): VAULT_SECRET_ID$/,
    );
  });

  it('treats an empty value as absent', () => {
    setAll();
    process.env.HEDERA_PUBLIC_KEY = '';
    expect(() => createHederaClient()).toThrow(
      'Missing environment variable(s): HEDERA_PUBLIC_KEY',
    );
  });

  it('refuses a public key of the wrong length', () => {
    setAll();
    process.env.HEDERA_PUBLIC_KEY = 'c2hvcnQ=';
    expect(() => createHederaClient()).toThrow(
      'HEDERA_PUBLIC_KEY is not an Ed25519 public key in base64',
    );
  });

  it('builds a client that signs with Vault, without a private key', () => {
    setAll();

    const client = createHederaClient();
    try {
      expect(client.operatorAccountId?.toString()).toBe('0.0.1');
      expect(client.operatorPublicKey?.toStringRaw()).toBe(
        publicKey.toStringRaw(),
      );
      expect(createVaultSigner).toHaveBeenCalledWith({
        address: 'http://127.0.0.1:8200',
        roleId: 'test-role-id',
        secretId: 'test-secret-id',
      });
    } finally {
      client.close();
    }
  });

  it('uses the address of VAULT_ADDR', () => {
    setAll();
    process.env.VAULT_ADDR = 'http://vault:8200';

    const client = createHederaClient();
    client.close();

    expect(createVaultSigner).toHaveBeenCalledWith(
      expect.objectContaining({ address: 'http://vault:8200' }),
    );
  });
});
