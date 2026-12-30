import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { PrivateKey } from '@hashgraph/sdk';
import { DataSource } from 'typeorm';
import { AccountsService } from './../src/accounts/accounts.service';
import { AppModule } from './../src/app.module';
import { enableAppCors } from './../src/cors';
import { disablePoweredByHeader } from './../src/powered-by';
import { TokenVerifier } from './../src/auth/token-verifier';
import { createTestTokens } from './test-tokens';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let tempDir: string;
  let tokens: Awaited<ReturnType<typeof createTestTokens>>;
  // A writer may call every route, so these tests are about something else
  // than the access: see access.e2e-spec.ts.
  let writer: string;

  beforeAll(async () => {
    tokens = await createTestTokens();
    writer = await tokens.bearer('writer');
    // Throwaway credentials: no .env file needed, and nothing real is used.
    const { publicKey } = PrivateKey.generateED25519();
    process.env.HEDERA_ACCOUNT_ID = '0.0.1';
    process.env.HEDERA_PUBLIC_KEY = Buffer.from(
      publicKey.toBytesRaw(),
    ).toString('base64');
    // Vault is only called at the first signature, and these tests sign nothing.
    process.env.VAULT_ROLE_ID = 'test-role-id';
    process.env.VAULT_SECRET_ID = 'test-secret-id';
    // Fixed here so the CORS tests do not depend on the shell environment.
    process.env.CORS_ORIGIN = 'http://localhost:3001';
    // A throwaway database file: the test never opens the real hedera-wallet.db.
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hedera-wallet-e2e-'));
    process.env.DATABASE_PATH = path.join(tempDir, 'test.db');
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(TokenVerifier)
      .useValue(tokens.verifier)
      .compile();

    app = moduleFixture.createNestApplication();
    enableAppCors(app);
    disablePoweredByHeader(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Welcome to Hedera Wallet API by M. Bakkar!');
  });

  it('does not send the X-Powered-By header', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);

    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('uses the database file given by DATABASE_PATH', () => {
    expect(fs.existsSync(process.env.DATABASE_PATH as string)).toBe(true);
  });

  it('creates the tables with the expected names', async () => {
    const dataSource = app.get(DataSource);
    const rows = await dataSource.query<{ name: string }[]>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );

    expect(rows.map((row) => row.name)).toEqual([
      'accounts',
      'associations',
      'messages',
      'token_transfers',
      'tokens',
      'topics',
    ]);
  });

  it('keeps no column for a private key in the accounts table', async () => {
    const dataSource = app.get(DataSource);
    const columns = await dataSource.query<{ name: string }[]>(
      "SELECT name FROM pragma_table_info('accounts') ORDER BY cid",
    );
    const names = columns.map((column) => column.name);

    expect(names).toContain('accountId');
    expect(names).not.toContain('privateKey');
  });

  it('/ (GET) sends the configured CORS origin, and never another one', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'http://localhost:3001');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );

    const other = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'http://other.example');
    expect(other.headers['access-control-allow-origin']).not.toBe(
      'http://other.example',
    );
  });

  it('/accounts (OPTIONS) answers a preflight request with 204', async () => {
    const response = await request(app.getHttpServer())
      .options('/accounts')
      .set('Origin', 'http://localhost:3001')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );
  });

  // The body is checked before any call to Hedera, so these tests need no network.
  it('/accounts/transfer (POST) rejects an empty body with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/accounts/transfer')
      .set('Authorization', writer)
      .send({});

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(body.message).toContain('fromAccountId must be a string');
  });

  it('/accounts (POST) rejects a negative initial balance with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/accounts')
      .set('Authorization', writer)
      .send({ initialBalance: -1 });

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(body.message).toContain('initialBalance must not be less than 0');
  });

  it('/accounts (POST) rejects a property that is not in the DTO with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/accounts')
      .set('Authorization', writer)
      .send({ initialBalance: -1, extra: 'x' });

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(body.message).toContain('property extra should not exist');
  });

  // The query is checked before any read of the database or call to Hedera.
  it('/tokens (GET) rejects a limit above 100 with 400', async () => {
    const response = await request(app.getHttpServer())
      .get('/tokens?limit=500')
      .set('Authorization', writer);

    expect(response.status).toBe(400);
    const body = response.body as { message: string[] };
    expect(body.message).toContain('limit must not be greater than 100');
  });

  // Each test starts a new application, so the counters start again from zero.
  describe('rate limit', () => {
    const tooMany = 'Too many requests. Wait a minute and try again.';

    // Sends the same request several times, one after the other.
    async function repeat(
      times: number,
      send: () => PromiseLike<{ status: number }>,
    ) {
      const statuses: number[] = [];
      for (let i = 0; i < times; i++) {
        statuses.push((await send()).status);
      }
      return statuses;
    }

    // The validation refuses this body, so nothing is sent to Hedera. The
    // request still counts: the limit is checked before the validation.
    it.each([
      '/accounts',
      '/accounts/transfer',
      '/tokens',
      '/tokens/associate',
      '/tokens/transfer',
      '/topics',
      '/topics/0.0.1/messages',
    ])('%s (POST) accepts 10 requests per minute', async (url) => {
      const send = () =>
        request(app.getHttpServer())
          .post(url)
          .set('Authorization', writer)
          .send({ extra: 'x' });

      expect(await repeat(10, send)).toEqual(Array(10).fill(400));
      const response = await send().expect(429);
      expect((response.body as { message: string }).message).toBe(tooMany);
    });

    it('/accounts/:accountId (GET) accepts 10 requests per minute', async () => {
      // Reading an account is a paid query: it is replaced here.
      jest
        .spyOn(app.get(AccountsService), 'getAccountInfo')
        .mockResolvedValue({} as never);
      const send = () =>
        request(app.getHttpServer())
          .get('/accounts/0.0.1')
          .set('Authorization', writer);

      expect(await repeat(10, send)).toEqual(Array(10).fill(200));
      await send().expect(429);
    });

    it('counts each route on its own', async () => {
      const send = (url: string) => () =>
        request(app.getHttpServer())
          .post(url)
          .set('Authorization', writer)
          .send({ extra: 'x' });

      await repeat(10, send('/accounts'));
      await send('/accounts')().expect(429);
      await send('/tokens')().expect(400);
    });

    it.each([
      { url: '/tokens?limit=500', status: 400 },
      { url: '/topics/0.0.1/messages', status: 200 },
    ])('$url (GET) accepts 60 requests per minute', async ({ url, status }) => {
      const send = () =>
        request(app.getHttpServer()).get(url).set('Authorization', writer);

      expect(await repeat(60, send)).toEqual(Array(60).fill(status));
      await send().expect(429);
    });

    // Docker Compose calls this route every 5 seconds to check the health.
    it('/ (GET) has no limit', async () => {
      const send = () => request(app.getHttpServer()).get('/');

      expect(await repeat(61, send)).toEqual(Array(61).fill(200));
    });
  });
});
