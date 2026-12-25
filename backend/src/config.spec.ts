import {
  DEFAULT_AUTH_AUDIENCE,
  DEFAULT_AUTH_ISSUER,
  DEFAULT_CORS_ORIGIN,
  DEFAULT_DATABASE_PATH,
  DEFAULT_MIRROR_NODE_URL,
  DEFAULT_PORT,
  getAuthAudience,
  getAuthIssuer,
  getAuthJwksUrl,
  getCorsOrigin,
  getDatabasePath,
  getMirrorNodeUrl,
  getPort,
} from './config';

describe('config', () => {
  const saved = {
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    PORT: process.env.PORT,
    DATABASE_PATH: process.env.DATABASE_PATH,
    MIRROR_NODE_URL: process.env.MIRROR_NODE_URL,
    AUTH_ISSUER: process.env.AUTH_ISSUER,
    AUTH_AUDIENCE: process.env.AUTH_AUDIENCE,
    AUTH_JWKS_URL: process.env.AUTH_JWKS_URL,
  };

  beforeEach(() => {
    delete process.env.CORS_ORIGIN;
    delete process.env.PORT;
    delete process.env.DATABASE_PATH;
    delete process.env.MIRROR_NODE_URL;
    delete process.env.AUTH_ISSUER;
    delete process.env.AUTH_AUDIENCE;
    delete process.env.AUTH_JWKS_URL;
  });

  afterAll(() => {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  });

  describe('the settings of the sign-in', () => {
    it('are those of the local Keycloak when nothing is set', () => {
      expect(getAuthIssuer()).toBe(DEFAULT_AUTH_ISSUER);
      expect(getAuthAudience()).toBe(DEFAULT_AUTH_AUDIENCE);
      expect(getAuthJwksUrl()).toBe(
        `${DEFAULT_AUTH_ISSUER}/protocol/openid-connect/certs`,
      );
    });

    it('reads the signing keys under the issuer that is set', () => {
      process.env.AUTH_ISSUER = 'https://id.example/realms/wallet';

      expect(getAuthJwksUrl()).toBe(
        'https://id.example/realms/wallet/protocol/openid-connect/certs',
      );
    });

    it('can read the signing keys at another address than the issuer', () => {
      process.env.AUTH_JWKS_URL = 'http://keycloak:8080/certs';

      expect(getAuthJwksUrl()).toBe('http://keycloak:8080/certs');
      expect(getAuthIssuer()).toBe(DEFAULT_AUTH_ISSUER);
    });
  });

  describe('getCorsOrigin()', () => {
    it('returns the default origin when CORS_ORIGIN is absent', () => {
      expect(getCorsOrigin()).toBe(DEFAULT_CORS_ORIGIN);
    });

    it('returns the default origin when CORS_ORIGIN is empty', () => {
      process.env.CORS_ORIGIN = '';
      expect(getCorsOrigin()).toBe(DEFAULT_CORS_ORIGIN);
    });

    it('returns CORS_ORIGIN when it is set', () => {
      process.env.CORS_ORIGIN = 'https://wallet.example.com';
      expect(getCorsOrigin()).toBe('https://wallet.example.com');
    });
  });

  describe('getDatabasePath()', () => {
    it('returns the default path when DATABASE_PATH is absent', () => {
      expect(getDatabasePath()).toBe(DEFAULT_DATABASE_PATH);
    });

    it('returns the default path when DATABASE_PATH is empty', () => {
      process.env.DATABASE_PATH = '';
      expect(getDatabasePath()).toBe(DEFAULT_DATABASE_PATH);
    });

    it('returns DATABASE_PATH when it is set', () => {
      process.env.DATABASE_PATH = '/tmp/other.db';
      expect(getDatabasePath()).toBe('/tmp/other.db');
    });
  });

  describe('getPort()', () => {
    it('returns the default port when PORT is absent', () => {
      expect(getPort()).toBe(DEFAULT_PORT);
    });

    it('returns PORT as a number when it is set', () => {
      process.env.PORT = '4000';
      expect(getPort()).toBe(4000);
    });

    it.each(['abc', '0', '70000', '3000.5', '-1'])(
      'throws a clear error for PORT="%s"',
      (value) => {
        process.env.PORT = value;
        expect(() => getPort()).toThrow(`Invalid PORT "${value}"`);
      },
    );
  });

  describe('getMirrorNodeUrl()', () => {
    it('returns the default URL when MIRROR_NODE_URL is absent', () => {
      expect(getMirrorNodeUrl()).toBe(DEFAULT_MIRROR_NODE_URL);
    });

    it('returns the default URL when MIRROR_NODE_URL is empty', () => {
      process.env.MIRROR_NODE_URL = '';
      expect(getMirrorNodeUrl()).toBe(DEFAULT_MIRROR_NODE_URL);
    });

    it('returns the URL given by MIRROR_NODE_URL', () => {
      process.env.MIRROR_NODE_URL = 'https://mirror.example.com';
      expect(getMirrorNodeUrl()).toBe('https://mirror.example.com');
    });
  });
});
