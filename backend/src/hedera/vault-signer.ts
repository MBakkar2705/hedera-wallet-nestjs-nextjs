// Signs with the operator key kept in Vault (Transit engine). The backend
// never sees the private key: it logs in with AppRole and sends the bytes.
const KEY_NAME = 'hedera-operator';
// The version the Hedera account was created with: a rotation of the key
// must not change the key that signs.
const KEY_VERSION = 1;
const TIMEOUT_MS = 5000;

export class VaultError extends Error {}

export interface VaultConfig {
  address: string;
  roleId: string;
  secretId: string;
}

export function createVaultSigner(
  config: VaultConfig,
  fetchFn: typeof fetch = fetch,
): (bytes: Uint8Array) => Promise<Uint8Array> {
  let token: string | undefined;

  async function post(path: string, body: unknown, badge?: string) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (badge) headers['X-Vault-Token'] = badge;
    let response: Response;
    try {
      response = await fetchFn(`${config.address}/v1/${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new VaultError('Vault cannot be reached');
    }
    if (response.status === 503) {
      throw new VaultError('Vault is sealed or unavailable');
    }
    return response;
  }

  async function logIn(): Promise<string> {
    const response = await post('auth/approle/login', {
      role_id: config.roleId,
      secret_id: config.secretId,
    });
    if (!response.ok) throw new VaultError('Vault refused the login');
    const { auth } = (await response.json()) as {
      auth: { client_token: string };
    };
    return auth.client_token;
  }

  return async function sign(bytes) {
    const path = `transit/sign/${KEY_NAME}`;
    const body = {
      input: Buffer.from(bytes).toString('base64'),
      key_version: KEY_VERSION,
    };
    token ??= await logIn();
    let response = await post(path, body, token);
    // 403: the temporary token has expired. Log in again, once.
    if (response.status === 403) {
      token = await logIn();
      response = await post(path, body, token);
    }
    if (!response.ok) {
      throw new VaultError(`Vault refused to sign (status ${response.status})`);
    }
    const { data } = (await response.json()) as { data: { signature: string } };
    // The answer is "vault:v1:<signature in base64>".
    return new Uint8Array(Buffer.from(data.signature.split(':')[2], 'base64'));
  };
}
