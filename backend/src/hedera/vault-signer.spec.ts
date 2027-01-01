import { createVaultSigner, VaultError } from './vault-signer';

const CONFIG = {
  address: 'http://vault.example.com:8200',
  roleId: 'test-role-id',
  secretId: 'test-secret-id',
};
const BYTES = new Uint8Array([1, 2, 3]);
const SIGNATURE = Buffer.alloc(64, 7);

function answer(status: number, body: unknown = {}) {
  return { ok: status < 300, status, json: () => Promise.resolve(body) };
}

const login = (token: string) => answer(200, { auth: { client_token: token } });

const signed = () =>
  answer(200, {
    data: { signature: `vault:v1:${SIGNATURE.toString('base64')}` },
  });

// A fake fetch: each call answers with the next given answer.
function fetchWith(...answers: unknown[]) {
  const fake = jest.fn();
  for (const next of answers) {
    fake.mockResolvedValueOnce(next);
  }
  return fake;
}

function callOf(fake: jest.Mock, index: number) {
  const [url, init] = fake.mock.calls[index] as [string, RequestInit];
  return { url, init };
}

describe('createVaultSigner()', () => {
  it('asks Vault nothing before the first signature', () => {
    const fake = fetchWith();

    createVaultSigner(CONFIG, fake);

    expect(fake).not.toHaveBeenCalled();
  });

  it('logs in, then signs with the token of the login', async () => {
    const fake = fetchWith(login('token-1'), signed());

    const result = await createVaultSigner(CONFIG, fake)(BYTES);

    expect(Buffer.from(result)).toEqual(SIGNATURE);
    expect(callOf(fake, 0).url).toBe(
      'http://vault.example.com:8200/v1/auth/approle/login',
    );
    expect(callOf(fake, 0).init.body).toBe(
      JSON.stringify({ role_id: 'test-role-id', secret_id: 'test-secret-id' }),
    );
    const sign = callOf(fake, 1);
    expect(sign.url).toBe(
      'http://vault.example.com:8200/v1/transit/sign/hedera-operator',
    );
    expect(sign.init.headers).toMatchObject({ 'X-Vault-Token': 'token-1' });
    expect(sign.init.body).toBe(
      JSON.stringify({ input: 'AQID', key_version: 1 }),
    );
    expect(sign.init.signal).toBeInstanceOf(AbortSignal);
  });

  it('logs in only once for two signatures', async () => {
    const fake = fetchWith(login('token-1'), signed(), signed());
    const sign = createVaultSigner(CONFIG, fake);

    await sign(BYTES);
    await sign(BYTES);

    expect(fake).toHaveBeenCalledTimes(3);
  });

  it('logs in again when the token is refused', async () => {
    const fake = fetchWith(
      login('token-1'),
      signed(),
      answer(403),
      login('token-2'),
      signed(),
    );
    const sign = createVaultSigner(CONFIG, fake);

    await sign(BYTES);
    await sign(BYTES);

    expect(callOf(fake, 4).init.headers).toMatchObject({
      'X-Vault-Token': 'token-2',
    });
  });

  it('gives up when the new token is refused too', async () => {
    const fake = fetchWith(
      login('token-1'),
      answer(403),
      login('token-2'),
      answer(403),
    );

    await expect(createVaultSigner(CONFIG, fake)(BYTES)).rejects.toThrow(
      'Vault refused to sign',
    );
    expect(fake).toHaveBeenCalledTimes(4);
  });

  it('says that Vault is sealed or unavailable', async () => {
    const fake = fetchWith(answer(503));

    await expect(createVaultSigner(CONFIG, fake)(BYTES)).rejects.toThrow(
      'Vault is sealed or unavailable',
    );
  });

  it('says that Vault cannot be reached', async () => {
    const fake = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));

    await expect(createVaultSigner(CONFIG, fake)(BYTES)).rejects.toThrow(
      'Vault cannot be reached',
    );
  });

  it('says that the login is refused', async () => {
    const fake = fetchWith(answer(400));

    await expect(createVaultSigner(CONFIG, fake)(BYTES)).rejects.toThrow(
      'Vault refused the login',
    );
  });

  it('keeps the secret and the token out of its errors', async () => {
    const fake = fetchWith(
      login('token-1'),
      answer(500, { errors: ['token-1 test-secret-id'] }),
    );

    const error: unknown = await createVaultSigner(
      CONFIG,
      fake,
    )(BYTES).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(VaultError);
    expect(String(error)).not.toMatch(/token-1|test-secret-id/);
  });
});
