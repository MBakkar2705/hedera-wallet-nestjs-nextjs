import { jwtVerify, JWTVerifyGetKey } from 'jose';

export interface Caller {
  id: string;
  roles: string[];
}

// Checks an access token of the identity provider and says who calls.
export class TokenVerifier {
  constructor(
    private readonly keys: JWTVerifyGetKey,
    private readonly issuer: string,
    private readonly audience: string,
  ) {}

  // Rejects unless the signature, the algorithm, the issuer, the audience and
  // the date of expiry are all right.
  async verify(token: string): Promise<Caller> {
    const { payload } = await jwtVerify(token, this.keys, {
      algorithms: ['RS256'],
      issuer: this.issuer,
      audience: this.audience,
      requiredClaims: ['exp', 'sub'],
    });

    return {
      id: payload.sub as string,
      roles: readRoles(payload.realm_access),
    };
  }
}

// Keycloak writes the roles of a realm as { "roles": [...] } under realm_access.
// Anything else gives no role.
function readRoles(realmAccess: unknown): string[] {
  const roles = (realmAccess as { roles?: unknown } | undefined)?.roles;
  if (!Array.isArray(roles)) {
    return [];
  }
  return roles.filter((role): role is string => typeof role === 'string');
}
