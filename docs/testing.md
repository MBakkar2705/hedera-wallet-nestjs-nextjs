# Testing

The backend has unit tests and one end-to-end test. Both run with Jest ([ADR 0003](adr/0003-jest-for-backend-tests.md)). The frontend has no automated test: it is checked by lint, format check, build and by hand in a browser. The CI runs the same checks on every push ([ci.md](ci.md)).

## Commands

Run them from the root of the repository. The CI runs all of them without a secret, so none needs a key.

| Command | What it checks |
|---|---|
| `pnpm test` | The unit tests of the backend. |
| `pnpm test:cov` | The same tests, with a coverage report. |
| `pnpm --filter backend test:e2e` | The end-to-end test of the backend. |
| `pnpm --filter backend lint` | ESLint on `backend/src` and `backend/test`. |
| `pnpm --filter backend format:check` | Prettier, without changing a file. `pnpm --filter backend format` rewrites the files. |
| `pnpm --filter backend build` | The TypeScript build of the backend (`nest build`). |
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

## Unit tests

- The tests are the `*.spec.ts` files next to the code, in `backend/src/`. There is one file for each of these: the three services, the app controller, the configuration, the Hedera client, the exception filter, the mirror node client, the private key reader and the token amounts.
- They replace the Hedera SDK and the repositories with mocks, and the mirror node with a fake `fetch`. They run without network, credentials or database file.
- `pnpm test` prints a warning of the Hedera SDK, raised in `read-private-key.spec.ts`: "Consider using fromStringECDSA() or fromStringED25519()…". The tests pass (observed on 2026-12-14).
- A passing unit test says nothing about the real network. The routes were run by hand on the testnet: see [api.md](api.md).

## End-to-end test

The test is `backend/test/app.e2e-spec.ts`, with 10 tests. It starts the application module in the same process and sends requests with supertest. From the code:

- It sets throwaway credentials: the account `0.0.1` and a key generated at each run. It creates its database in a temporary folder of the system and removes it at the end. It never opens `hedera-wallet.db`.
- It checks `GET /`, that the database file is the one given by `DATABASE_PATH`, that the six tables have exactly the names of [data-model.md](data-model.md), and that `accounts` has no `privateKey` column.
- It checks the CORS header and a preflight request.
- It checks that an empty body on `POST /accounts/transfer`, a negative `initialBalance`, a property that is not in the DTO and `limit=500` on `GET /tokens` are refused with 400. The refusal comes before any call to Hedera.

## Coverage

`pnpm test:cov` writes the report in `backend/coverage/`. Open `backend/coverage/lcov-report/index.html` in a browser. The folder is ignored by Git. No minimum is required: `backend/jest.config.js` has no coverage threshold.

Totals on 2026-12-14:

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 99.66 % | 97.8 % | 97.29 % | 99.63 % |

Two files are below 100 %:

| File | Statements | Branches | Functions | Lines | Not covered |
|---|---|---|---|---|---|
| `accounts/entities/account.entity.ts` | 90 % | 100 % | 0 % | 87.5 % | Line 17. |
| `hedera/mirror-node.ts` | 100 % | 91.66 % | 100 % | 100 % | Branches on lines 33 and 64. |

The table of the report lists only the files that the unit tests load. The controllers of accounts, tokens and topics, the modules, the DTOs, `main.ts` and `cors.ts` are not in it, so the totals do not measure them.

## What is not tested

- No Jest test calls the Hedera network.
- The frontend has no automated test.
