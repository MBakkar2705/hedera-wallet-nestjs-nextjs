import { INestApplication, RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import {
  DiscoveryModule,
  DiscoveryService,
  MetadataScanner,
} from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { PrivateKey } from '@hashgraph/sdk';
import { AccountsService } from './../src/accounts/accounts.service';
import { AppModule } from './../src/app.module';
import { ACCESS_RULE, AccessRule } from './../src/auth/access';
import { TokenVerifier } from './../src/auth/token-verifier';
import { TokensService } from './../src/tokens/tokens.service';
import { TopicsService } from './../src/topics/topics.service';
import { createTestTokens } from './test-tokens';

// The rule of every route of the API. A new route must be added here.
const ROUTES: Record<string, AccessRule> = {
  'GET /': 'public',
  'GET /accounts/:accountId': 'reader',
  'GET /tokens': 'reader',
  'GET /topics/:topicId/messages': 'reader',
  'POST /accounts': 'writer',
  'POST /accounts/transfer': 'writer',
  'POST /tokens': 'writer',
  'POST /tokens/associate': 'writer',
  'POST /tokens/transfer': 'writer',
  'POST /topics': 'writer',
  'POST /topics/:topicId/messages': 'writer',
};

const READS = ['/accounts/0.0.1', '/tokens', '/topics/0.0.1/messages'];
const WRITES = [
  '/accounts',
  '/accounts/transfer',
  '/tokens',
  '/tokens/associate',
  '/tokens/transfer',
  '/topics',
  '/topics/0.0.1/messages',
];

describe('Access to the routes (e2e)', () => {
  let app: INestApplication<App>;
  let tempDir: string;
  let tokens: Awaited<ReturnType<typeof createTestTokens>>;

  beforeAll(async () => {
    // Throwaway credentials and database, as in app.e2e-spec.ts.
    const { publicKey } = PrivateKey.generateED25519();
    process.env.HEDERA_ACCOUNT_ID = '0.0.1';
    process.env.HEDERA_PUBLIC_KEY = Buffer.from(
      publicKey.toBytesRaw(),
    ).toString('base64');
    // Vault is only called at the first signature, and these tests sign nothing.
    process.env.VAULT_ROLE_ID = 'test-role-id';
    process.env.VAULT_SECRET_ID = 'test-secret-id';
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hedera-wallet-access-'));
    process.env.DATABASE_PATH = path.join(tempDir, 'test.db');
    tokens = await createTestTokens();
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function start(verifier: TokenVerifier) {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule, DiscoveryModule],
    })
      .overrideProvider(TokenVerifier)
      .useValue(verifier)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  }

  beforeEach(async () => {
    await start(tokens.verifier);
    // A request that gets through must never reach Hedera.
    jest
      .spyOn(app.get(AccountsService), 'getAccountInfo')
      .mockResolvedValue({} as never);
    jest
      .spyOn(app.get(TokensService), 'listTokens')
      .mockResolvedValue({} as never);
    jest.spyOn(app.get(TopicsService), 'getMessages').mockResolvedValue([]);
  });

  afterEach(async () => {
    await app.close();
  });

  const get = (url: string, authorization?: string) => {
    const call = request(app.getHttpServer()).get(url);
    return authorization ? call.set('Authorization', authorization) : call;
  };

  // The validation refuses this body, so nothing is sent to Hedera: a 400 means
  // that the request got past the check of the access.
  const post = (url: string, authorization?: string) => {
    const call = request(app.getHttpServer()).post(url).send({ extra: 'x' });
    return authorization ? call.set('Authorization', authorization) : call;
  };

  // Reads the routes from the application itself, so none can be forgotten.
  it('gives the expected rule to every route', () => {
    const scanner = app.get(MetadataScanner);
    const rules: Record<string, AccessRule | undefined> = {};

    for (const { instance, metatype } of app
      .get(DiscoveryService)
      .getControllers()) {
      const prototype = Object.getPrototypeOf(instance) as Record<
        string,
        object
      >;
      for (const name of scanner.getAllMethodNames(prototype)) {
        const handler = prototype[name];
        const method = Reflect.getMetadata(METHOD_METADATA, handler) as
          RequestMethod | undefined;
        if (method === undefined) {
          continue;
        }

        const parts = [
          Reflect.getMetadata(PATH_METADATA, metatype as object) as string,
          Reflect.getMetadata(PATH_METADATA, handler) as string,
        ];
        const url = `/${parts.join('/').split('/').filter(Boolean).join('/')}`;
        rules[`${RequestMethod[method]} ${url}`] = Reflect.getMetadata(
          ACCESS_RULE,
          handler,
        ) as AccessRule | undefined;
      }
    }

    expect(rules).toEqual(ROUTES);
  });

  it('announces in Swagger what each protected route may refuse', () => {
    const { paths } = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    const announced: Record<string, string[]> = {};
    const expected: Record<string, string[]> = {};

    for (const [route, rule] of Object.entries(ROUTES)) {
      const [method, url] = route.split(' ');
      // Swagger writes "{accountId}" where the route says ":accountId".
      const operation =
        paths[url.replace(/:(\w+)/g, '{$1}')]?.[
          method.toLowerCase() as 'get' | 'post'
        ];
      announced[route] = Object.keys(operation?.responses ?? {}).filter(
        (code) => ['401', '403', '503'].includes(code),
      );
      expected[route] = rule === 'public' ? [] : ['401', '403', '503'];
    }

    expect(announced).toEqual(expected);
  });

  it('lets anyone call GET /', async () => {
    await get('/').expect(200);
  });

  it.each(READS)('GET %s asks for a token', async (url) => {
    await get(url).expect(401);
  });

  it.each(WRITES)('POST %s asks for a token', async (url) => {
    await post(url).expect(401);
  });

  it.each(READS)('GET %s is open to a reader and to a writer', async (url) => {
    await get(url, await tokens.bearer('reader')).expect(200);
    await get(url, await tokens.bearer('writer')).expect(200);
  });

  it.each(READS)('GET %s refuses a user without a role', async (url) => {
    await get(url, await tokens.bearer()).expect(403);
  });

  it.each(WRITES)('POST %s is closed to a reader', async (url) => {
    await post(url, await tokens.bearer('reader')).expect(403);
  });

  it.each(WRITES)('POST %s is open to a writer', async (url) => {
    await post(url, await tokens.bearer('writer')).expect(400);
  });

  it.each([
    ['no scheme', 'abc'],
    ['another scheme', 'Basic abc'],
    ['an empty token', 'Bearer '],
    ['a token that is not one', 'Bearer abc'],
  ])('answers 401 to %s', async (_case, authorization) => {
    await get('/tokens', authorization).expect(401);
  });

  it('answers 401 to a token signed by someone else', async () => {
    const stranger = await createTestTokens();

    await get('/tokens', await stranger.bearer('writer')).expect(401);
  });

  it('counts the refused requests in the rate limit', async () => {
    for (let i = 0; i < 10; i++) {
      await post('/accounts').expect(401);
    }

    await post('/accounts').expect(429);
  });

  // Keycloak stopped or wrongly addressed is not the fault of the caller.
  it('answers 503 when the signing keys cannot be fetched', async () => {
    await app.close();
    const unreachable = () => Promise.reject(new TypeError('fetch failed'));
    await start(new TokenVerifier(unreachable, 'issuer', 'audience'));

    await get('/tokens', await tokens.bearer('reader')).expect(503);
  });
});
