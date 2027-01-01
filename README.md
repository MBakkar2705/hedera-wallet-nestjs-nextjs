# Hedera Minimalist Wallet

[![CI](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/actions/workflows/ci.yml)

A minimal wallet for the Hedera testnet: a REST API (NestJS, TypeScript) and a web interface (Next.js).

Learning project. The backend started in July 2025 as the answer to the backend path of the Deep Tech Academy Hedera Challenge. The frontend and the later evolutions of the backend were added from October 2026 ([docs/history.md](docs/history.md)). It works on the testnet only and is not a model for production: see [Known limits](#known-limits).

This project is built with the assistance of Claude (Anthropic), under my supervision.

## What it does

- **Sign-in with Keycloak**: the web interface signs the user in (authorization code with PKCE), and every route of the API but `GET /` asks for a token with the role `reader` or `writer`. A reader does not see the forms that create or send.
- **11 routes**: create an account and read its balance, its tokens and its key, send HBAR, create a token, associate an account with it and send it, create a topic, send a message to it and list the messages that the backend stores. The routes are in [docs/api.md](docs/api.md) and in Swagger (`/api`).
- **4 screens** in the web interface: accounts, transfer, tokens and topics. The private key of the account that signs is typed in the page and kept in memory only.
- **Operator key in Vault**: the backend does not hold the private key of the operator account. It asks Vault for each signature. The tokens it holds are sent from the web interface without typing any key.
- **A local SQLite database** with 6 tables, where the backend keeps what it creates ([docs/data-model.md](docs/data-model.md)).

Below, the Accounts page of the web interface.

![The Accounts page of the web interface, with no active account](docs/images/interface-accounts.png)

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|3001: pages| F[Frontend<br/>Next.js]
    U -->|8180: sign-in| K
    U -->|3000: API calls| A[Backend<br/>NestJS]
    A -->|Hedera SDK| H[Hedera testnet]
    A --> D[(SQLite)]
    A -->|decimals of the tokens| M[Mirror node]
    A -->|keys of the tokens| K[Keycloak]
    A -->|signatures of the operator| V[Vault]
```

The numbers are the default ports. Technologies: NestJS, TypeScript, `@hashgraph/sdk`, TypeORM with SQLite, Jest, React Testing Library, Next.js, React, Tailwind CSS, a pnpm workspace, Keycloak, HashiCorp Vault, Docker and Docker Compose, and GitHub Actions.

## Quick start

You need Node.js 22.12 or later, pnpm 10.11.0 (with Corepack: `corepack enable`), Docker (for Vault), Keycloak 26.8.4 (with Docker or from its archive) and a funded Hedera testnet account. This is a **demonstration on the testnet, not a model for production**.

1. Create the file of the credentials from its template: `copy backend\.env.example backend\.env` (PowerShell). The file `.env` is ignored by Git.
2. From the root of the repository: `pnpm install`.
3. Set up Vault, which keeps the key of the operator account: follow [Vault](docs/getting-started.md#vault). Vault has to be unsealed again after each restart.
4. Start Keycloak and create the two demo accounts. With Docker: create a file `.env` at the root of the repository with `KC_BOOTSTRAP_ADMIN_PASSWORD` and `DEMO_USER_PASSWORD`, two passwords of your own (without `$`, which Docker Compose reads as a variable), then run `docker compose up -d keycloak keycloak-init`. `keycloak-init` creates the accounts, then stops: before you sign in, wait until `docker compose ps -a keycloak-init` shows `Exited (0)`. Without Docker: see [Keycloak](docs/getting-started.md#keycloak).
5. Start the backend: `pnpm run start`. It listens on http://localhost:3000 and Swagger is on `/api`.
6. In a second terminal, start the frontend: `pnpm --filter frontend dev`, then open http://localhost:3001.
7. Click **Sign in**. `writer-demo` can read, create and send; `reader-demo` can only read. The password of both is the value of `DEMO_USER_PASSWORD`, or the one given to each account without Docker.

Tried on Windows 11 with PowerShell. The CI runs the checks on Linux, but it does not run the application against the testnet. The variables, Docker, Docker Compose (the backend and the frontend in containers) and the layout of the repository: [docs/getting-started.md](docs/getting-started.md).

## What is shown

Figures observed on 2027-01-01. The commands and the details are in [docs/testing.md](docs/testing.md) and [docs/ci.md](docs/ci.md).

- **126 unit tests** in 14 suites, all passed. They run without network, credentials or database file.
- **63 end-to-end tests**, all passed, on a temporary database, without Keycloak.
- **Coverage of the unit tests**: 99.75 % of statements, 96.77 % of branches, 98.07 % of functions and 99.73 % of lines. No minimum is required.
- **414 frontend tests** in 27 suites, all passed. Coverage of the files of the report: 93.54 % of statements, 96.78 % of branches, 96.84 % of functions and 93.54 % of lines. Three files have no test.
- **Lint, format check and build** of the backend and the frontend: all ended with exit code 0.
- **CI**: one workflow with three jobs (the tests, the build of the two Docker images, and the start of the stack with a check that the services answer and that a protected route refuses a call without a token), on every push and every pull request. The state of `main` is the badge at the top. The runs observed are in [docs/ci.md](docs/ci.md).

The design decisions are recorded in the [ADRs](docs/adr/README.md), each with what was proven and what was not.

## Known limits

What the project does not do or has not proven, by theme. Each point is detailed in [docs/next-steps.md](docs/next-steps.md), in the item of [docs/backend-evolutions.md](docs/backend-evolutions.md) or in the section "Not proven" of the ADR concerned. What was checked and what was not is in [docs/verification.md](docs/verification.md).

- **Scope**: a demonstration on the Hedera testnet. It must not be used with real funds ([ADR 0009](docs/adr/0009-private-keys-in-the-frontend.md)).
- **Security**: the API asks for a token and a role, and the web interface signs in with Keycloak (item 7). Private keys travel in request bodies and are typed in a web page, where a script of the page can read them. The records have no owner. Keycloak runs in development mode, over HTTP. Vault signs what the backend asks, without reading it. Chosen for this local demo: Vault on the same machine, without TLS and with one unseal share ([ADR 0027](docs/adr/0027-keycloak-and-vault-for-authentication-and-signing.md) says what production would use).
- **Keys**: for an account whose key is a list or a threshold key, an ECDSA key of 64 hexadecimal characters is refused with `INVALID_SIGNATURE`. The DER form works ([ADR 0023](docs/adr/0023-private-key-read-with-the-type-of-the-account.md)).
- **API**: the treasury of a new token is always the operator account, an HBAR transfer needs at least 1 HBAR, and tokens are created with 0 decimals (items 6 and 8). A token transfer takes the smallest unit of the token (item 33). The messages of a topic come from the local database only (item 14). The decimals of the tokens come from the public mirror node. When it cannot be read, `decimals` and `amount` are `null` ([ADR 0024](docs/adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)).
- **Data**: the SQLite file is local. At startup TypeORM creates the missing tables (`synchronize: true`), and there is no migration ([ADR 0021](docs/adr/0021-explicit-table-names-and-a-new-database.md)).
- **Interface**: a truncated account ID is sent and can show another account (item 35). After a successful transfer, a form that fails its checks keeps the previous result on the page (item 39, read in the code and not run). In dark mode, 4 elements of `/topics` fail the contrast audit of Lighthouse (2026-11-19). The form fields have no `id` or `name` (items 36 and 37).
- **Tests and CI**: the association and the token transfer of a threshold account were not tried (item 34). The CI builds the two Docker images and starts the stack, but does not deploy. A failure of a test, of the lint or of the format check was not provoked on purpose. The frontend tests run in jsdom, not in a browser, and three files have no test.
- **Docker**: `compose.yaml` starts the backend, the frontend, Keycloak and Vault, on the testnet, as a demonstration.

## Documentation

- [Getting started](docs/getting-started.md): install, variables, frontend, Docker, Docker Compose and layout of the repository.
- [API](docs/api.md): the 11 routes, the responses, the errors and the requests that were run.
- [Data model](docs/data-model.md): the tables of the local database.
- [Tests](docs/testing.md): the commands, the results and the coverage.
- [Continuous integration](docs/ci.md): the workflow and the runs observed.
- [Known vulnerabilities](docs/known-vulnerabilities.md): the open Dependabot alerts, how each was judged and what was decided.
- [Verification](docs/verification.md): what was checked, where, how and with what result, and what was not tested.
- [Backend evolutions](docs/backend-evolutions.md): the items of the evolutions of the backend, with how each was checked.
- [Index of the ADRs](docs/adr/README.md): the design decisions.
- [History](docs/history.md): how the project was built, lot by lot.
- [Next steps](docs/next-steps.md): the open items and the next lots.
- [Archive](docs/archive/): the earlier text of the README, kept as a record and not updated.
- [Security policy](SECURITY.md): how to report a vulnerability. Licence: [MIT](LICENSE).
