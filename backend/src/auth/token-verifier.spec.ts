import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { TokenVerifier } from './token-verifier';

const ISSUER = 'http://localhost:8180/realms/hedera-wallet';
const AUDIENCE = 'hedera-wallet-api';

// Real signed tokens, with a key pair made for the test: no Keycloak is needed.
describe('TokenVerifier', () => {
  type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
  let keys: Keys;
  let otherKeys: Keys;
  let verifier: TokenVerifier;

  beforeAll(async () => {
    keys = await generateKeyPair('RS256');
    otherKeys = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'test' };
    verifier = new TokenVerifier(
      createLocalJWKSet({ keys: [jwk] }),
      ISSUER,
      AUDIENCE,
    );
  });

  // A good token. A test changes one claim or the signing key to spoil it.
  // A claim set to undefined is left out of the token.
  function token(
    claims: Record<string, unknown> = {},
    key: Keys['privateKey'] = keys.privateKey,
  ): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({
      iss: ISSUER,
      aud: [AUDIENCE, 'account'],
      sub: 'user-1',
      exp: now + 300,
      realm_access: { roles: ['reader'] },
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .sign(key);
  }

  it('accepts a good token and gives the caller and the roles', async () => {
    await expect(verifier.verify(await token())).resolves.toEqual({
      id: 'user-1',
      roles: ['reader'],
    });
  });

  it.each([
    ['another issuer', { iss: 'http://localhost:8180/realms/other' }],
    ['another audience', { aud: 'account' }],
    ['no audience', { aud: undefined }],
    ['a date of expiry in the past', { exp: 1 }],
    ['no date of expiry', { exp: undefined }],
    ['no subject', { sub: undefined }],
  ])('refuses a token with %s', async (_case, claims) => {
    await expect(verifier.verify(await token(claims))).rejects.toThrow();
  });

  it('refuses a token signed with another key', async () => {
    await expect(
      verifier.verify(await token({}, otherKeys.privateKey)),
    ).rejects.toThrow();
  });

  it('refuses a token signed with another algorithm', async () => {
    const shared = new TextEncoder().encode('a'.repeat(32));
    const forged = await new SignJWT({ sub: 'user-1' })
      .setProtectedHeader({ alg: 'HS256', kid: 'test' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setExpirationTime('5m')
      .sign(shared);

    await expect(verifier.verify(forged)).rejects.toThrow();
  });

  it('refuses a token without a signature', async () => {
    const [, payload] = (await token()).split('.');
    const header = Buffer.from('{"alg":"none"}').toString('base64url');

    await expect(verifier.verify(`${header}.${payload}.`)).rejects.toThrow();
  });

  it.each([
    ['no realm_access', undefined],
    ['roles that are not a list', { roles: 'writer' }],
    ['entries that are not text', { roles: [1, null] }],
  ])('gives no role when the token has %s', async (_case, realmAccess) => {
    const caller = await verifier.verify(
      await token({ realm_access: realmAccess }),
    );

    expect(caller.roles).toEqual([]);
  });
});
