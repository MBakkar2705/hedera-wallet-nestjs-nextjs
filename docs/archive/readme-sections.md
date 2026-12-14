# The other sections of the README, as it described them

This file keeps, unchanged, the sections of the former README that are in neither of the two other archives: the description, the stack, the feature table, the project structure, the local persistence, the prerequisites, the environment variables, the frontend, the setup, the `curl.exe` reference, the start of the section on the tests, the Docker and CI section, the table of the lots, the list of the ADRs, the notes and the author. It is a record, not a description of the current project, and it is not updated: paths, figures and code have changed since. The current text is in [../getting-started.md](../getting-started.md), [../history.md](../history.md) and [../adr/README.md](../adr/README.md).

Moved from `README.md`, lines 26 to 97, 698 to 938 and 1255 to 1347, as of commit `eefbd54` (2026-11-19). The title, the badge and the table of contents are not kept. The only change is in the links: those to `docs/` start with `../`, so that they work from this folder.

---

## Description

This repository is a minimal wallet for the Hedera testnet. A REST API built with NestJS and TypeScript (the backend) provides account creation, HBAR transfers, token issuance and association, HTS token transfers, and HCS topic messaging. A Next.js application (the frontend) uses this API through four screens: accounts, transfer, tokens and topics.

All operations are executed via Hedera’s SDK and persisted locally using SQLite. The API is fully documented with Swagger and tested in isolation using Jest. The frontend is checked by lint, build and by hand in a browser. Everything targets the Hedera testnet: use testnet accounts only.

Main features:

- Hedera account management
- HBAR transfers
- Token creation and association
- Token transfers
- Topic creation and messaging via Hedera Consensus Service
- A web interface for these operations (accounts, transfer, tokens, topics)

Repository layout: the NestJS backend is in `backend/` and the Next.js frontend is in `frontend/`. Both are members of one pnpm workspace: `pnpm-workspace.yaml`, `pnpm-lock.yaml` and a minimal `package.json` are at the repository root. See [ADR 0012](../adr/0012-backend-and-frontend-in-sibling-folders.md).

---

## Tech Stack

Both applications:

- TypeScript
- pnpm (package manager, one workspace)

Backend:

- NestJS (backend framework)
- @hashgraph/sdk (Hedera SDK)
- SQLite (local data storage)
- Jest (unit testing)
- Supertest (end-to-end test)
- ESLint 9 and Prettier (lint and format)
- Swagger (API documentation)

Frontend:

- Next.js 16.4.6 (App Router, Turbopack)
- React 19.3.0
- Tailwind CSS 4
- ESLint 9

---

## Features & Progress

| Feature                                         | Status      |
|-------------------------------------------------|-------------|
| NestJS project initialization                   | Done        |
| Structure folders: accounts, tokens, topics     | Done        |
| Hedera account creation                         | Done        |
| Account info & balance retrieval                | Done        |
| HBAR transfer                                   | Done        |
| Fungible token creation                         | Done        |
| Token association                               | Done        |
| Token transfer                                  | Done        |
| Topic creation (HCS)                            | Done        |
| Topic message publication                       | Done        |
| Topic message retrieval                         | Done        |
| Unit tests with Jest                            | Done        |
| Swagger documentation generation                | Done        |
| README completion                               | Done        |
| Frontend: accounts screen                       | Done        |
| Frontend: HBAR transfer screen                  | Done        |
| Frontend: tokens screen                         | Done        |
| Frontend: topics screen                         | Done        |
| Frontend: design (Tailwind, local components)   | Done        |
| Backend and frontend in sibling folders         | Done        |
| Backend lint and format (ESLint, Prettier)      | Done        |
| Backend end-to-end test (supertest)             | Done        |
| CI: backend tests, lint, format check, e2e and build; frontend lint, format check and build | Done        |

---

## Project Structure

This structure reflects the actual GitHub repository contents, excluding sensitive and build-specific artifacts

```plaintext
hedera-wallet-nestjs-nextjs\
├── backend/
│   ├── src/
│   │   ├── app.controller.ts
│   │   ├── app.module.ts
│   │   ├── app.service.ts
│   │   ├── app.controller.spec.ts
│   │   ├── main.ts
│   │   ├── accounts/
│   │   ├── tokens/
│   │   ├── topics/
│   │   └── hedera/
│   ├── test/
│   ├── Dockerfile
│   ├── .env.example
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── jest.config.js
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.json
│   └── tsconfig.build.json
├── frontend/
├── docs/
├── .github/workflows/ci.yml
├── .dockerignore
├── .gitignore
├── CLAUDE.md
├── README.md
├── package.json
├── pnpm-lock.yaml
└── pnpm-workspace.yaml
```

---

## Local Persistence (SQLite)

This backend uses SQLite to persist Hedera-related entities locally.  
The database file hedera-wallet.db is automatically created in the folder the backend is started from. The path is read from the `DATABASE_PATH` variable (`backend/src/config.ts`) and defaults to the relative path `hedera-wallet.db`, so with `pnpm start` the file is `backend/hedera-wallet.db`.

---

### ORM: TypeORM  

Entities are defined using TypeORM decorators and synchronized on startup.

### Current Entities

| Entity               | Table             | Purpose                                                                  |
|----------------------|-------------------|--------------------------------------------------------------------------|
| AccountEntity        | `accounts`        | Stores created Hedera accounts locally (ID, public key, initial balance; never the private key) |
| TokenEntity          | `tokens`          | Stores created HTS fungible tokens                                       |
| AssociationEntity    | `associations`    | Tracks token associations per account                                    |
| TokenTransferEntity  | `token_transfers` | Persists HTS token transfers executed via API                            |
| TopicEntity          | `topics`          | Stores created HCS topics                                                |
| MessageEntity        | `messages`        | Stores messages published to HCS topics                                  |

HBAR transfers are not stored. The table names were made consistent on 2026-10-15 (see [ADR 0021](../adr/0021-explicit-table-names-and-a-new-database.md)); they were `topic_entity`, `message_entity` and `token_transfer_entity` before.

### Storage Location 
 
The database file is located at:  
backend/hedera-wallet.db

A database file created before 2026-10-15 has the old table names and still holds the private keys of the accounts that were created (until then they were stored in clear). With `synchronize: true`, TypeORM does not rename a table, so rename or delete such a file before starting the backend; it is then created again (see [ADR 0021](../adr/0021-explicit-table-names-and-a-new-database.md) and [ADR 0022](../adr/0022-private-key-returned-once-and-not-stored.md)). The files `*.db` are ignored by Git and by Docker.

### Configuration  

Configured in app.module.ts using TypeOrmModule.forRoot() with:

{
  type: 'sqlite',
  database: 'hedera-wallet.db',
  entities: [AccountEntity],
  synchronize: true
}

Repository Injection:

Repositories are injected using @InjectRepository() in services.

Example:

After creating a Hedera account via the SDK, the account is stored locally:

await this.accountRepo.save({
  accountId: '0.0.123456',
  publicKey: '...',
  initialBalance: 1000
});

Development Verification (VS Code):

To inspect the database during development:

- Install the SQLite Viewer extension in VS Code.
- Right-click on hedera-wallet.db in the file explorer.
- Select "Open with SQLite Viewer".
- Browse the relevant table (accounts, tokens, topics, etc.) to confirm persisted rows.

Each row includes:

- Entity-specific fields (e.g. accountId, tokenId, topicId)
- Metadata (e.g. initialBalance, symbol, memo)
- CreatedAt 

This method applies to all future entities stored in SQLite

---

## Prerequisites

- Node.js >= 20.9 (required by the Next.js frontend)
- pnpm 10.11.0, the version pinned in `packageManager` (with Corepack: `corepack enable`, as in the Dockerfile)

---

## Environment Variables

Credentials are read from a `.env` file in the `backend/` folder (`dotenv` reads the file from the folder the backend is started from, which is `backend/` with `pnpm start`). Create it from the template and fill in your own Hedera testnet values:

copy backend\.env.example backend\.env

- `HEDERA_ACCOUNT_ID`, `HEDERA_PRIVATE_KEY`: the operator account, which pays the fees of what the backend sends: from the code, the lookups, the creation of accounts and tokens, and the transfers of HBAR. Observed: the lookups cost the operator about 0.00113 ℏ each (earlier lot), and for a transfer of HBAR on 2026-10-13 the transaction ID started with the operator account and the sender lost exactly the amount sent. They are read once, by `createHederaClient()` (`backend/src/hedera/hedera-client.ts`), and the client built from them is shared by the Hedera, accounts and tokens modules.

The application exits at startup, with `Missing environment variable(s): ...`, if one of the two is missing or empty. Observed (2026-10-13) with both absent; the cases with only one absent or with an empty value are covered by unit tests only. `OPERATOR_ID` and `OPERATOR_KEY`, read before [ADR 0017](../adr/0017-one-operator-account-and-one-shared-hedera-client.md), are no longer read: an older `.env` can keep them (the backend started with them present) or drop them (the backend started with them commented out); both observed. Use a testnet account only. See [ADR 0007](../adr/0007-environment-variables.md) and [ADR 0017](../adr/0017-one-operator-account-and-one-shared-hedera-client.md).

Four optional variables have a default and can be added to the same `.env` file:

- `CORS_ORIGIN`: the one origin allowed to call the API from a browser. Default: `http://localhost:3001`. An empty value gives the default.
- `PORT`: the port the API listens on. Default: `3000`. A value that is not an integer between 1 and 65535 stops the application at startup with `Invalid PORT "..."`.
- `DATABASE_PATH`: the SQLite file. Default: `hedera-wallet.db`, relative to the folder the backend is started from (`backend/` with `pnpm start`). An empty value gives the default.
- `MIRROR_NODE_URL`: the mirror node that gives the decimals of the tokens (ADR 0024). Default: `https://testnet.mirrornode.hedera.com`. An empty value gives the default. When the mirror node cannot be read, the lookup of an account still answers, with `decimals` and `amount` set to `null`.

Observed (2026-10-13): with `PORT=3005`, Swagger answered on `http://localhost:3005/api`; with `PORT=abc`, the backend printed `Invalid PORT "abc": expected an integer between 1 and 65535` and stopped. The frontend reads the API address from `NEXT_PUBLIC_API_URL` (`frontend/lib/api.ts`, default `http://localhost:3000`): it has to be set if `PORT` is changed. That was not tested.

Observed (2026-10-13): with the default `DATABASE_PATH`, the backend started and the Tokens page, which reads the tokens from the database, listed the 3 tokens created before. A value other than the default was used by the end-to-end test only, not on the running backend.

---

## Frontend

The frontend is a Next.js application in the `frontend/` folder. It is a member of the pnpm workspace (see `pnpm-workspace.yaml`): a single `pnpm install` at the repository root installs the backend and the frontend, with one `pnpm-lock.yaml` at the root. See [ADR 0008](../adr/0008-frontend-integration-in-the-repository.md).

Current state: first version complete. Four screens, tested by hand in a browser against the running backend: the accounts screen (`/accounts`) creates an account, looks up an account and chooses the active account, the transfer screen (`/transfer`) sends HBAR from the active account, and the tokens screen (`/tokens`) creates a token, associates the active account with it and transfers tokens, and the topics screen (`/topics`) creates a topic, publishes a message and lists the messages of a topic. The account lookup shows the HBAR balance and the associated tokens with their symbol and balance, and the tokens screen lists the tokens created through the backend, 10 per page (both since 2026-10-13, see [ADR 0015](../adr/0015-structured-amounts-and-token-balances.md) and [ADR 0016](../adr/0016-paginated-list-of-the-tokens.md)). The messages of a topic come from the local database of the backend. Lint and build pass, locally and in the CI. Backend changes that would help the frontend are listed in [docs/backend-evolutions.md](../backend-evolutions.md).

Active account: to sign an operation, the user activates an account (account ID and private key) on `/accounts`. It is held in React state (`frontend/lib/active-account.tsx`), the top bar shows the account ID only, and the key is typed in a masked text field (not a password field, so that the browser does not offer to save it). It is forgotten when the user clicks Forget, after 5 minutes without a click or key press (checked by hand), or when the page is loaded again. See [ADR 0010](../adr/0010-active-account-in-memory.md). When an account is activated, the page asks the backend for the account and checks, in the browser, that the private key belongs to it: an unknown account, a key that does not belong to the account, a key that cannot be read, an account whose key is not a single key, or a backend that cannot be reached refuses the activation (see [ADR 0019](../adr/0019-check-of-the-account-and-its-key-at-activation.md)). The check uses `@hashgraph/sdk`, loaded with `import()` when an account is activated, and the lookup of an account shows its public key. Tokens created by the backend are held by its operator account, so sending them requires activating that account with its key, typed in the form (Hedera testnet only, see [ADR 0009](../adr/0009-private-keys-in-the-frontend.md)). Every page carries a Content Security Policy with a new nonce for each request, set in `frontend/proxy.ts`; the pages are rendered for each request, and the browser may only call the application and the API address (see [ADR 0020](../adr/0020-content-security-policy-with-a-nonce.md)).

Design: the colors are defined once in `frontend/app/globals.css` (Tailwind 4 tokens, indigo and violet, dark values defined but not displayed yet). The repeated parts of the interface are local components in `frontend/components/ui/` (`Button`, `Field`, `Panel`, `Callout`, `CodeValue`), and the header, the brand mark and the active account bar are in `frontend/components/`. The design uses Tailwind only, with no UI library. Keys and transaction values have a Copy button with a warning about the clipboard. See [ADR 0011](../adr/0011-design-system-tailwind-local-components.md).

The API address is defined in one place, `frontend/lib/api.ts` (variable `NEXT_PUBLIC_API_URL`, default `http://localhost:3000`).

Scripts defined in `frontend/package.json`: dev, build, start, lint.

Start the frontend from the repository root:

pnpm --filter frontend dev

The frontend runs on http://localhost:3001 and the backend on http://localhost:3000.

CORS: the backend allows a single origin, read from `CORS_ORIGIN` (default http://localhost:3001; read in `backend/src/config.ts`, applied by `backend/src/cors.ts`, called from `backend/src/main.ts`). The server puts that origin in `Access-Control-Allow-Origin` also when the request comes from another origin: it does not refuse the request, the browser blocks the page from reading the answer. Observed (2026-10-13): with curl, `Origin: http://other.example` got `Access-Control-Allow-Origin: http://localhost:3001`; with `CORS_ORIGIN=http://localhost:3002`, the accounts page on http://localhost:3001 showed "Cannot reach the API" and the browser console reported `blocked by CORS policy: The 'Access-Control-Allow-Origin' header has a value 'http://localhost:3002' that is not equal to the supplied origin`; with the default origin, the account lookup works from the frontend. Checked earlier, before the variable existed: the browser sent a preflight request (204) before the POST (201) from the accounts page. The end-to-end test checks the header and a preflight request answered with 204.

Private keys: some endpoints take a private key in the request body (Hedera testnet demo only). The frontend keeps keys in page memory only: never in localStorage, sessionStorage, cookies, URLs or logs. Signing with a wallet instead of sending a key is a possible evolution, not implemented: it would require changes in the backend (`backend/src/`) and in its tests. See [ADR 0009](../adr/0009-private-keys-in-the-frontend.md) and [ADR 0010](../adr/0010-active-account-in-memory.md).

---

## Setup Instructions

Create `backend/.env` first (see [Environment Variables](#environment-variables)), then, from the repository root:

pnpm install
pnpm run start

The backend listens on http://localhost:3000 (Swagger at http://localhost:3000/api). In a second terminal, start the frontend, which listens on http://localhost:3001:

pnpm --filter frontend dev

---

## curl.exe Quick Reference (Windows CMD)

GET requests:

curl.exe http://localhost:3000/accounts/0.0.6368522

POST requests (must specify method and headers):
curl.exe -X POST http://localhost:3000/accounts ^
  -H "Content-Type: application/json" ^
  -d "{\"initialBalance\":10}"

General syntax:

curl.exe -X <METHOD> <URL> -H "Content-Type: application/json" -d "<JSON payload>"

---

## Running Tests

Jest is configured for unit testing the backend modules (AccountsService, TokensService, TopicsService) using the NestJS testing tools.

Installation was done via pnpm:

pnpm add -D jest ts-jest @types/jest @nestjs/testing

pnpm exec ts-jest config:init

The generated file `backend/jest.config.js` serves as the base configuration.
Jest runs in TypeScript mode with auto-discovery of .spec.ts files.

Available commands:

pnpm run test       // Runs all test suites (from the repository root)

pnpm run test:cov   // Runs all tests and generates coverage report

The coverage report includes detailed metrics per file, function, branch, and line.
It is stored in the `coverage` folder of `backend/` (the Jest default, `coverage/lcov-report/index.html`) after execution.

Lint, format and end-to-end commands (from the repository root; the CI runs them with `pnpm --filter backend`):

pnpm --filter backend lint          // ESLint on backend/src and backend/test

pnpm --filter backend format:check  // Prettier check, no file modified

pnpm --filter backend format        // Prettier rewrites the files

pnpm --filter backend test:e2e      // End-to-end test

The end-to-end test is `backend/test/app.e2e-spec.ts`. It starts the application module, checks the response of `GET /`, checks the CORS header and a preflight request, and checks that two invalid request bodies, one invalid query (`GET /tokens?limit=500`) and one property that is not in the DTO are refused with a 400 (the body or the query is checked before any call to Hedera), and checks in its throwaway database that the tables are exactly `accounts`, `associations`, `messages`, `token_transfers`, `tokens` and `topics` and that `accounts` has no `privateKey` column. It sets throwaway Hedera credentials itself (a key generated at each run), so no `.env` file is needed to run it. It uses a throwaway database file in the temporary folder of the system (`DATABASE_PATH`, set at the start of the test and removed at the end; the removal was not checked by hand), so the test no longer opens `hedera-wallet.db`. Observed (2026-10-13): the last modification time of `backend/hedera-wallet.db` did not change after `pnpm test` and `pnpm --filter backend test:e2e`. The Hedera clients are closed when the application closes: without that, Jest did not exit (observed).

There is no frontend test script yet. The frontend is checked by `pnpm --filter frontend lint`, `pnpm --filter frontend format:check` (Prettier with its default style, `pnpm --filter frontend format` rewrites the files), `pnpm --filter frontend build` and by hand in a browser. The CI runs the lint, the format check and the build.

Tests will be structured per service using .spec.ts files under `backend/src/`.
Coverage confirms execution paths for each feature listed

---

## Docker and CI

A multi-stage Dockerfile (`backend/Dockerfile`) builds a production image of the backend (Node 22, pnpm via corepack, runs as non-root user). The lockfile and the workspace files are at the repository root, so the image is built from the repository root, with `-f` and the final dot (the build context):

docker build -f backend/Dockerfile -t hedera-wallet .

Credentials are not included in the image (`.env` files are excluded by `.dockerignore`).
Running the container requires the two operator variables described in [Environment Variables](#environment-variables), provided at runtime:

docker run --rm --init -p 3000:3000 --env-file backend/.env hedera-wallet

Without these variables, the application exits at startup. The `--init` option is needed for Ctrl+C to stop the container. Without it, Ctrl+C had no effect after about 30 seconds and `docker stop` took about 10 seconds; with it, Ctrl+C stopped the container in about 2 seconds (all observed). In the Nest log, the application is process 1 without `--init` and process 7 with it. The cause was not tested separately.

The GitHub Actions workflow (.github/workflows/ci.yml) installs dependencies with pnpm, runs the backend tests (`pnpm test`), the backend lint, the backend format check, the backend end-to-end test and the backend build, then the lint, the format check and the build of the frontend, on every push and pull request.

---

## Backend evolutions

The backend evolutions listed in [docs/backend-evolutions.md](../backend-evolutions.md) are made in lots: one branch, one pull request and one merge per lot. The table lists the lots merged into main.

| Lot               | What it changes                                                                                                                                                 | Items  | ADR                    |
|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|--------|------------------------|
| Rules and tooling | Rules for the AI assistant, backend lint and Prettier format check, runnable end-to-end test, Hedera clients closed at shutdown, CI steps, `docker run --init` | 11, 15 | 0004, 0005, 0006, 0013 |
| Error handling    | Hedera errors become 404 and 400 through a global filter, empty topic answers 200, request bodies validated by a global ValidationPipe | 1, 2, 13, 20 | 0014 |
| Token responses   | Structured balances and token details next to the formatted fields of the account lookup, amount value and unit on transfers, paginated list of the tokens created by the backend | 3, 4, 5 | 0015, 0016 |
| Configuration     | CORS origin, port and database path read from environment variables, one operator account and one shared Hedera client (the operator pays every operation, HBAR transfers included), end-to-end test isolated from the local database | 9, 10, 24 | 0017 |
| Strict TypeScript | `strict: true` in the backend, with `!` on the 75 properties of the entities and DTO that a library fills; the CI builds the backend | 16, 25 | 0018 |
| Frontend CSP      | An account is checked when it is activated (`GET /accounts/:accountId` also returns its public key, and the frontend checks in the browser that the typed private key belongs to it); the lookup button is named Get info; every page carries a Content Security Policy with a nonce for each request | 19 | 0019, 0020 |
| Hygiene and security | Tables named `topics`, `messages` and `token_transfers` (a new database, no migration), the private key of a created account returned once and no longer stored, a private key of 64 hexadecimal characters read with the type of the account, dead code removed, a ValidationPipe that refuses unknown properties, a Prettier check for the frontend | 17, 18, 26, 27, 28, 29 | 0021, 0022, 0023 |
| Verification (first part) | The route `POST /accounts` documents 201; a private key that cannot be read answers 400 instead of 500; fragments of private keys removed from the README examples | 21, 22, 30 | 0015, 0023 (notes) |
| Security updates | Next.js 16.4.6, the backend dependencies updated inside their ranges, an override of `protobufjs` 8.0.1, a CI status badge | 31 | 0005, 0006, 0008, 0019, 0020 (notes) |
| Verification (second part) | The decimals of the tokens read from the mirror node and shown by the frontend (ADR 0024), a README contract fix, a dead line removed, and the checks of the lot recorded in the items and the notes of the ADR | 2, 3, 5, 9, 10, 16, 23, 24, 25, 27, 28, 32, 33, 34, 35, 36, 37, 38 | 0024 (new); notes in 0003-0006, 0010-0020, 0022, 0023 |

---

## Architecture Decision Records

Design decisions are recorded in `docs/adr/`, one file per decision, following the template [0000-template.md](../adr/0000-template.md). Each record has a Verification section that separates what was proven from what was not.

The records are numbered in the order of the project: first the backend, then the frontend and what goes with it.

**Backend**

- [ADR 0001: NestJS as the backend framework](../adr/0001-nestjs-as-backend-framework.md)
- [ADR 0002: SQLite and TypeORM for persistence](../adr/0002-sqlite-and-typeorm-for-persistence.md)
- [ADR 0003: Jest for the backend tests](../adr/0003-jest-for-backend-tests.md)
- [ADR 0004: Rules for the AI coding assistant](../adr/0004-ai-assistant-rules.md)
- [ADR 0005: A multi-stage Docker image for the backend](../adr/0005-docker-image-for-the-backend.md)
- [ADR 0006: Continuous integration with GitHub Actions](../adr/0006-github-actions-continuous-integration.md)
- [ADR 0007: Environment variables](../adr/0007-environment-variables.md)

**Frontend and repository layout**

- [ADR 0008: Frontend integration in the repository](../adr/0008-frontend-integration-in-the-repository.md)
- [ADR 0009: Private keys in the frontend](../adr/0009-private-keys-in-the-frontend.md)
- [ADR 0010: Active account held in memory](../adr/0010-active-account-in-memory.md)
- [ADR 0011: Design system with Tailwind tokens and local components](../adr/0011-design-system-tailwind-local-components.md)
- [ADR 0012: Backend and frontend in sibling folders](../adr/0012-backend-and-frontend-in-sibling-folders.md)

**Backend evolutions**

- [ADR 0013: Backend lint, format and end-to-end checks](../adr/0013-backend-lint-format-and-e2e-checks.md)
- [ADR 0014: A global filter that turns Hedera errors into HTTP responses](../adr/0014-global-filter-for-hedera-errors.md)
- [ADR 0015: Structured amounts and token balances next to the formatted fields](../adr/0015-structured-amounts-and-token-balances.md)
- [ADR 0016: A paginated list of the tokens created by the backend](../adr/0016-paginated-list-of-the-tokens.md)
- [ADR 0017: One operator account in the environment and one shared Hedera client](../adr/0017-one-operator-account-and-one-shared-hedera-client.md)
- [ADR 0018: TypeScript strict mode in the backend, with `!` on the properties filled by a library](../adr/0018-typescript-strict-mode-in-the-backend.md)
- [ADR 0019: Check of the account and of its key when an account is activated](../adr/0019-check-of-the-account-and-its-key-at-activation.md)
- [ADR 0020: Content Security Policy with a nonce for each request](../adr/0020-content-security-policy-with-a-nonce.md)
- [ADR 0021: Explicit names for the tables, and a new database instead of a migration](../adr/0021-explicit-table-names-and-a-new-database.md)
- [ADR 0022: The private key of a created account is returned once and not stored](../adr/0022-private-key-returned-once-and-not-stored.md)
- [ADR 0023: A private key of 64 hexadecimal characters is read with the type of the account](../adr/0023-private-key-read-with-the-type-of-the-account.md)
- [ADR 0024: The decimals of the tokens come from the mirror node](../adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)

The records were renumbered to follow this order. Earlier commit messages use the former numbers: former 0001 is now 0009, 0002 is 0008, 0003 is 0007, 0005 is 0010, 0006 is 0011 and 0007 is 0012. The former 0008 to 0012 were never committed under those numbers. ADR 0004 keeps its number.

---

## Notes

- The frontend and the backend both run TypeScript in strict mode (`strict: true`). In the backend, the properties of the entities and of the request DTOs, which a library fills (TypeORM, the validation), are declared with `!` (see [ADR 0018](../adr/0018-typescript-strict-mode-in-the-backend.md)); a new class of this kind needs the same.
- Both applications are structured for testability.
- Backend: modules are isolated by responsibility (accounts, tokens, topics, etc.).
- Backend: SQLite is used for lightweight storage during development.
- Frontend: the API address is defined in one place, and no secret is put in the frontend code (see [ADR 0009](../adr/0009-private-keys-in-the-frontend.md)).

---

## Author

Developed by Mohamed Bakkar  
