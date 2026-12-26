import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { TokenVerifier } from './../src/auth/token-verifier';

const ISSUER = 'http://localhost:8180/realms/hedera-wallet';
const AUDIENCE = 'hedera-wallet-api';

// Stands in for Keycloak: a key pair made for the test, the verifier that
// trusts it, and tokens signed with it. The verification itself is the real one.
export async function createTestTokens() {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test' };

  return {
    verifier: new TokenVerifier(
      createLocalJWKSet({ keys: [jwk] }),
      ISSUER,
      AUDIENCE,
    ),
    // The value of the Authorization header of a user with these roles.
    async bearer(...roles: string[]): Promise<string> {
      const token = await new SignJWT({ realm_access: { roles } })
        .setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setSubject('user-1')
        .setExpirationTime('5m')
        .sign(privateKey);
      return `Bearer ${token}`;
    },
  };
}
