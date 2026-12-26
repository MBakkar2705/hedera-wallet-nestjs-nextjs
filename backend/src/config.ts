// Values read from environment variables, with their defaults.
// Each function reads process.env when it is called, not when the file is imported.

export const DEFAULT_CORS_ORIGIN = 'http://localhost:3001';
export const DEFAULT_PORT = 3000;
export const DEFAULT_DATABASE_PATH = 'hedera-wallet.db';
export const DEFAULT_MIRROR_NODE_URL = 'https://testnet.mirrornode.hedera.com';
export const DEFAULT_AUTH_ISSUER = 'http://localhost:8180/realms/hedera-wallet';
export const DEFAULT_AUTH_AUDIENCE = 'hedera-wallet-api';

// The one origin allowed to call the API from a browser. An empty value gives the default.
export function getCorsOrigin(): string {
  return process.env.CORS_ORIGIN || DEFAULT_CORS_ORIGIN;
}

// The SQLite file. A relative path is relative to the folder the backend is started from.
export function getDatabasePath(): string {
  return process.env.DATABASE_PATH || DEFAULT_DATABASE_PATH;
}

// The mirror node that gives the decimals of the tokens. An empty value gives the default.
export function getMirrorNodeUrl(): string {
  return process.env.MIRROR_NODE_URL || DEFAULT_MIRROR_NODE_URL;
}

// Who must have issued the access tokens: the address written inside them.
export function getAuthIssuer(): string {
  return process.env.AUTH_ISSUER || DEFAULT_AUTH_ISSUER;
}

// Who the access tokens must be meant for.
export function getAuthAudience(): string {
  return process.env.AUTH_AUDIENCE || DEFAULT_AUTH_AUDIENCE;
}

// Where the signing keys are read. It differs from the issuer when the backend
// reaches Keycloak by another address, as inside Docker.
export function getAuthJwksUrl(): string {
  return (
    process.env.AUTH_JWKS_URL ||
    `${getAuthIssuer()}/protocol/openid-connect/certs`
  );
}

// The port the API listens on. An absent or empty value gives the default.
export function getPort(): number {
  const raw = process.env.PORT;
  if (!raw) {
    return DEFAULT_PORT;
  }

  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `Invalid PORT "${raw}": expected an integer between 1 and 65535`,
    );
  }
  return port;
}
