# Testing

The backend has unit tests and end-to-end tests. Both run with Jest ([ADR 0003](adr/0003-jest-for-backend-tests.md)). The frontend has unit and component tests, which run with Jest and React Testing Library ([ADR 0025](adr/0025-jest-and-react-testing-library-for-the-frontend-tests.md)). It is also checked by lint, format check, build and by hand in a browser. The CI runs the same checks on every push ([ci.md](ci.md)).

## Commands

Run them from the root of the repository. The CI runs all of them without a secret, so none needs a key.

| Command | What it checks |
|---|---|
| `pnpm test` | The unit tests of the backend. |
| `pnpm test:cov` | The same tests, with a coverage report. |
| `pnpm --filter backend test:e2e` | The end-to-end tests of the backend. |
| `pnpm --filter backend lint` | ESLint on `backend/src` and `backend/test`. |
| `pnpm --filter backend format:check` | Prettier, without changing a file. `pnpm --filter backend format` rewrites the files. |
| `pnpm --filter backend build` | The TypeScript build of the backend (`nest build`). |
| `pnpm --filter frontend test` | The unit and component tests of the frontend. |
| `pnpm --filter frontend test:cov` | The same tests, with a coverage report. |
| `pnpm --filter frontend lint` | ESLint on the frontend. |
| `pnpm --filter frontend format:check` | Prettier on the frontend. `pnpm --filter frontend format` rewrites the files. |
| `pnpm --filter frontend build` | The Next.js build. |

### Results on 2026-12-14

Run with Node v22.23.4 and pnpm 10.11.0. Every command ended with exit code 0, and `git status --short` was empty afterwards.

| Command | Result | Time |
|---|---|---|
| `pnpm test` | 10 suites, 84 tests, all passed | 44 s |
| `pnpm test:cov` | 10 suites, 84 tests, all passed | 38 s |
| `pnpm --filter backend test:e2e` | 1 suite, 10 tests, all passed | 20 s |
| `pnpm --filter backend lint` | no problem reported | 20 s |
| `pnpm --filter backend format:check` | all files use the Prettier style | 3 s |
| `pnpm --filter backend build` | no error | 12 s |
| `pnpm --filter frontend lint` | no problem reported | 22 s |
| `pnpm --filter frontend format:check` | all files use the Prettier style | 3 s |
| `pnpm --filter frontend build` | no error | 23 s |

### Results of the frontend on 2026-12-15

The frontend was run again after the tests were added, with Node v22.23.4 and pnpm 10.11.0.

| Command | Result | Time |
|---|---|---|
| `pnpm --filter frontend test` | 20 suites, 346 tests, all passed | 53 s |
| `pnpm --filter frontend test:cov` | 20 suites, 346 tests, all passed | 61 s |
| `pnpm --filter frontend lint` | no problem reported | 12 s |
| `pnpm --filter frontend format:check` | all files use the Prettier style | 5 s |
| `pnpm --filter frontend build` | no error, the same 6 routes and the proxy | 21 s |

### Results of the frontend on 2026-12-28

Run after the changes of part 12e, on a Windows 11 machine with PowerShell.

| Command | Result |
|---|---|
| `pnpm --filter frontend test` | 27 suites, 408 tests, all passed |
| `pnpm --filter frontend test:cov` | 27 suites, 408 tests, all passed |
| `pnpm --filter frontend lint` | no problem reported |
| `pnpm --filter frontend format:check` | all files use the Prettier style |
| `pnpm --filter frontend build` | no error, with the new route `/auth/callback` |

The run of `test:cov` ended with the warning of Jest that a worker process did not exit gracefully. The cause is not known.

### Results of the backend on 2026-12-24

Run after the changes of part 12c, on a Windows 11 machine with PowerShell. The frontend was not run again: no file of the frontend changed.

| Command | Result |
|---|---|
| `pnpm test` | 11 suites, 92 tests, all passed |
| `pnpm test:cov` | 11 suites, 92 tests, all passed |
| `pnpm --filter backend test:e2e` | 1 suite, 23 tests, all passed |
| `pnpm --filter backend lint` | no problem reported |
| `pnpm --filter backend format:check` | all files use the Prettier style |
| `pnpm --filter backend build` | no error |

### Results of the backend on 2026-12-26

Run after the changes of part 12d, on a Windows 11 machine with PowerShell. The frontend was not run again: no file of the frontend changed.

| Command | Result |
|---|---|
| `pnpm test:cov` | 12 suites, 108 tests, all passed |
| `pnpm --filter backend test:e2e` | 2 suites, 63 tests, all passed |
| `pnpm --filter backend lint` | no problem reported |
| `pnpm --filter backend format:check` | all files use the Prettier style |
| `pnpm --filter backend build` | no error |

Two things were seen on this machine on 2026-12-25 and their causes are not known:

- One run of the end-to-end tests failed on 3 of its 23 tests of that time (timeouts of 5 s, `SQLITE_BUSY`, `EBUSY`; 92 s for the suite) while Docker Desktop was open. After Docker Desktop was closed, the 23 tests passed in 33 s. That Docker Desktop was the cause is not established.
- Two runs of `pnpm test` ended with the warning of Jest that a worker process did not exit gracefully (item 12 of [backend-evolutions.md](backend-evolutions.md)).

### Results on 2027-01-01

Run after the changes of part 12f, on a Windows 11 machine with PowerShell.

| Command | Result |
|---|---|
| `pnpm test:cov` | 14 suites, 126 tests, all passed |
| `pnpm --filter backend test:e2e` | 2 suites, 63 tests, all passed |
| `pnpm --filter backend lint` | no problem reported |
| `pnpm --filter backend format:check` | all files use the Prettier style |
| `pnpm build` | no error |
| `pnpm --filter frontend test` | 27 suites, 414 tests, all passed |
| `pnpm --filter frontend test:cov` | 27 suites, 414 tests, all passed |
| `pnpm --filter frontend lint` | no problem reported |
| `pnpm --filter frontend format:check` | all files use the Prettier style |
| `pnpm --filter frontend build` | no error |

One run of the end-to-end tests ended with the warning of Jest that a worker process did not exit gracefully. A run with `--detectOpenHandles` showed no warning and reported no open handle. The cause is not known.

## Backend unit tests

- The tests are the `*.spec.ts` files next to the code, in `backend/src/`. There is one file for each of these: the three services, the app controller, the configuration, the Hedera client, the exception filter, the mirror node client, the private key reader, the token amounts, the maximum values of the DTOs (`request-limits.spec.ts`) and the check of the access tokens (`auth/token-verifier.spec.ts`, 13 tests with keys that the tests generate). Since part 12f there is also one for the signature by Vault (`hedera/vault-signer.spec.ts`) and one for the sender of a token transfer (`tokens/dto/transfer-token.dto.spec.ts`).
- They replace the Hedera SDK and the repositories with mocks, and the mirror node with a fake `fetch`. They run without network, credentials or database file.
- `pnpm test` prints a warning of the Hedera SDK, raised in `read-private-key.spec.ts`: "Consider using fromStringECDSA() or fromStringED25519()…". The tests pass (observed on 2026-12-14 and on 2026-12-24).
- A passing unit test says nothing about the real network. The routes were run by hand on the testnet: see [api.md](api.md).

## Backend end-to-end tests

There are two files in `backend/test/`: `app.e2e-spec.ts` with 23 tests and `access.e2e-spec.ts` with 40. Both start the application module in the same process and send requests with supertest. Neither needs Keycloak: they replace the keys of Keycloak with keys generated by the test (`test/test-tokens.ts`).

`access.e2e-spec.ts` checks, from the code:

- the rule of every route, read from the application itself and compared with a list, so a new route has to be added to it;
- that Swagger announces 401, 403 and 503 on the protected routes and on no other;
- the answers without a token, with a token signed by someone else, with each role, and 503 when the keys cannot be fetched;
- that refused requests count in the rate limit.

`app.e2e-spec.ts` sends its requests with the token of a `writer`. From the code:

- It sets throwaway credentials: the account `0.0.1` and a key generated at each run. It creates its database in a temporary folder of the system and removes it at the end. It never opens `hedera-wallet.db`.
- It checks `GET /`, that the database file is the one given by `DATABASE_PATH`, that the six tables have exactly the names of [data-model.md](data-model.md), and that `accounts` has no `privateKey` column.
- It checks the CORS header and a preflight request.
- It checks that an empty body on `POST /accounts/transfer`, a negative `initialBalance`, a property that is not in the DTO and `limit=500` on `GET /tokens` are refused with 400. The refusal comes before any call to Hedera.
- It checks that an answer has no header `X-Powered-By`.
- It checks the limit of requests: 10 per minute on the seven `POST` routes and on `GET /accounts/:accountId`, 60 on `GET /tokens` and `GET /topics/:topicId/messages`, none on `GET /`, and one count for each route. Each test starts a new application, so the counts start from zero. The requests of these tests send nothing to Hedera.

## Backend coverage

`pnpm test:cov` writes the report in `backend/coverage/`. Open `backend/coverage/lcov-report/index.html` in a browser. The folder is ignored by Git. No minimum is required: `backend/jest.config.js` has no coverage threshold.

Totals on 2027-01-01:

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 99.75 % | 96.77 % | 98.07 % | 99.73 % |

Four files are below 100 %:

| File | Statements | Branches | Functions | Lines | Not covered |
|---|---|---|---|---|---|
| `accounts/entities/account.entity.ts` | 90 % | 100 % | 0 % | 87.5 % | Line 17. |
| `auth/access.ts` | 100 % | 50 % | 100 % | 100 % | Line 29: the unit tests load only the public rule. The end-to-end tests run both. |
| `hedera/mirror-node.ts` | 100 % | 91.66 % | 100 % | 100 % | Branches on lines 33 and 64. |
| `hedera/vault-signer.ts` | 100 % | 90.9 % | 100 % | 100 % | Branch on line 19. |

The table of the report lists only the files that the unit tests load. The controllers of accounts, tokens and topics, the modules, `auth/auth.guard.ts`, `main.ts`, `cors.ts`, `powered-by.ts`, `rate-limit.ts` and some DTOs are not in it, so the totals do not measure them.

## Frontend tests

The specs are the `*.spec.ts` and `*.spec.tsx` files next to the code, in `frontend/`. There are 27 suites and 414 tests, all passed on 2027-01-01 (`pnpm --filter frontend test`).

| What | Spec files | Tests |
|---|---|---|
| The network layer: `lib/api.ts`, `accounts.ts`, `tokens.ts`, `topics.ts`, `transfer.ts` | 5 | 56 |
| The check of a private key against its account (`lib/account-key.ts`) | 1 | 21 |
| The conversion of the amounts of the tokens (`lib/token-amount.ts`) | 1 | 15 |
| The active account and its inactivity timer (`lib/active-account.tsx`) | 1 | 14 |
| The helper of the leak tests (`lib/test-utils.tsx`) | 1 | 15 |
| The shared components of `components/` and `components/ui/` | 6 | 31 |
| The sign-in and the roles: provider, settings of the library, reading of the role, header buttons, pages that ask to sign in, forms kept for writers, page of the return from Keycloak | 7 | 48 |
| The Content Security Policy of `proxy.ts` | 1 | 16 |
| The four pages: accounts 50, tokens 84, topics 37, transfer 27 | 4 | 198 |

- Each spec tests one layer. The specs of `lib/` replace `fetch`. The specs of the pages replace the functions of `lib/` with mocks and keep the real patterns of the IDs. The components are rendered as they are. The specs of the sign-in replace the object of `oidc-client-ts`, so they run without Keycloak. The check of the private key is replaced in the page specs and tested on its own, with the real SDK ([ADR 0025](adr/0025-jest-and-react-testing-library-for-the-frontend-tests.md)).
- The tests run in jsdom, except `lib/account-key.spec.ts` and `proxy.spec.ts`, which run in Node (`/** @jest-environment node */`). They run without the backend, the network or a key.
- The tests of a form cover the values that are refused, the state while the request is sent, the result and the error of the backend. No test uses a snapshot (observed on 2026-12-15: "Snapshots: 0 total").
- Five tests check that a private key typed in a page is not in `localStorage`, `sessionStorage`, the cookies, the URL or the calls to `console`: two on the accounts page, one on the transfer page and two on the tokens page. `lib/test-utils.spec.tsx` makes each kind of leak happen, to show that the helper sees it. None of the five tests was seen failing on a real leak in a page.
- The test "removes the previous result for an invalid account ID" is the test of item 35 of [backend-evolutions.md](backend-evolutions.md). It was seen failing before the fix and passing after it.
- The timeout of a test is 15 seconds (`testTimeout` in `frontend/jest.config.mjs`).

## Frontend coverage

`pnpm --filter frontend test:cov` writes the report in `frontend/coverage/`. The folder is ignored by Git and by the lint of the frontend. No minimum is required: `frontend/jest.config.mjs` has no coverage threshold.

Totals on 2027-01-01:

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 93.54 % | 96.78 % | 96.84 % | 93.54 % |

Six files are below 100 %:

| File | Statements | Branches | Functions | Lines | Not covered |
|---|---|---|---|---|---|
| `app/page.tsx` | 0 % | 0 % | 0 % | 0 % | Lines 1 to 75. |
| `components/AppHeader.tsx` | 0 % | 0 % | 0 % | 0 % | Lines 1 to 64. |
| `components/BrandMark.tsx` | 0 % | 0 % | 0 % | 0 % | Lines 1 to 25. |
| `app/tokens/page.tsx` | 100 % | 96.19 % | 100 % | 100 % | Branches on lines 120, 124, 227 and 256. |
| `app/transfer/page.tsx` | 100 % | 94.44 % | 100 % | 100 % | Branch on line 27. |
| `lib/auth.tsx` | 98.14 % | 80 % | 100 % | 98.14 % | Lines 105 and 106. |

No spec loads the first three files. The table of the report lists only the files that `collectCoverageFrom` names: `lib/`, `components/`, the `page.tsx` files of `app/` and `proxy.ts`, without the specs and `lib/test-utils.tsx`. `app/layout.tsx` is not in it, so the totals do not measure it.

## What is not tested

- No Jest test calls the Hedera network.
- No Jest test calls Keycloak. The CI and the checks by hand do ([ci.md](ci.md), [verification.md](verification.md)).
- No test runs in a real browser: the layout, the CSS, the contrast of the colours and the browser build of the SDK are not covered by the frontend tests.
- Three frontend files have no test: `app/page.tsx`, `components/AppHeader.tsx` and `components/BrandMark.tsx`.
- No test compares what the frontend sends with what the backend accepts: each side is tested on its own.
