# Getting started

How to install, configure and run the wallet on the Hedera testnet. Use testnet accounts only.

## Prerequisites

- **Node.js 22.** It is the version used by the CI (`.github/workflows/ci.yml`) and by the Docker images (`backend/Dockerfile` and `frontend/Dockerfile`). The repository does not declare a minimum version.
- **pnpm 10.11.0**, the version fixed by `packageManager` in the root `package.json`. With Corepack: `corepack enable`.
- **A Hedera testnet account** for the backend: its account ID and its private key are the operator variables below.
- **Docker**, with the `docker compose` command, only to run the backend and the frontend in containers.

## Install and run

Create `backend/.env` first (see the next section), then, from the root of the repository:

```powershell
pnpm install
pnpm run start
```

`pnpm run start` runs the `start` script of the backend (`nest start`). The backend listens on http://localhost:3000 and Swagger is on http://localhost:3000/api. In a second terminal, start the frontend:

```powershell
pnpm --filter frontend dev
```

The frontend listens on http://localhost:3001.

## Environment variables

The backend reads `backend/.env`. `dotenv` reads the file from the folder where the backend starts. With `pnpm run start`, that is `backend/`. Create it from the template, then fill in your own testnet values:

```powershell
copy backend\.env.example backend\.env
```

| Variable | Required | Default | Effect |
|---|---|---|---|
| `HEDERA_ACCOUNT_ID` | yes | | The operator account. It pays the fees of what the backend sends. |
| `HEDERA_PRIVATE_KEY` | yes | | The private key of the operator account. |
| `CORS_ORIGIN` | no | `http://localhost:3001` | The one origin allowed to call the API from a browser. An empty value gives the default. |
| `PORT` | no | `3000` | The port of the API. A value that is not an integer between 1 and 65535 stops the application at startup with `Invalid PORT "..."`. An empty value gives the default. |
| `DATABASE_PATH` | no | `hedera-wallet.db` | The SQLite file. A relative path is relative to the folder the backend is started from (`backend/` with `pnpm run start`). An empty value gives the default. |
| `MIRROR_NODE_URL` | no | `https://testnet.mirrornode.hedera.com` | The mirror node that gives the decimals of the tokens ([ADR 0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)). An empty value gives the default. |

If `HEDERA_ACCOUNT_ID` or `HEDERA_PRIVATE_KEY` is missing or empty, the application stops at startup with `Missing environment variable(s): ` followed by the names of the missing ones. `OPERATOR_ID` and `OPERATOR_KEY`, read before [ADR 0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md), are no longer read: an older `.env` can keep them.

The frontend has one variable, `NEXT_PUBLIC_API_URL`, with the default `http://localhost:3000`. It is read in one place, `frontend/lib/api.ts`. A `NEXT_PUBLIC_` variable is readable by any visitor of the site: only the address of the API goes there, never a secret. It has to be set when `PORT` is changed. In the Docker image, it is the build argument of the same name ([ADR 0026](adr/0026-docker-compose.md)).

The observations made on these variables (commands, dates, results) are in items 9 and 10 of [backend-evolutions.md](backend-evolutions.md) and in the notes of [ADR 0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md). The choice of the variables is in [ADR 0007](adr/0007-environment-variables.md).

## The frontend

The frontend is a Next.js application in `frontend/`, a member of the pnpm workspace ([ADR 0008](adr/0008-frontend-integration-in-the-repository.md), [ADR 0012](adr/0012-backend-and-frontend-in-sibling-folders.md)). It has four screens: `/accounts`, `/transfer`, `/tokens` and `/topics`.

Scripts of `frontend/package.json`: `dev` (port 3001), `build`, `start` (port 3001), `lint`, `format`, `format:check`, `test` and `test:cov`. The tests are described in [testing.md](testing.md).

- **Active account.** The user activates an account (account ID and private key) on `/accounts`. It is held in memory only: never in `localStorage`, `sessionStorage`, cookies, URLs or logs ([ADR 0009](adr/0009-private-keys-in-the-frontend.md), [ADR 0010](adr/0010-active-account-in-memory.md)). On activation, the page checks in the browser that the private key belongs to the account, and the key is not sent ([ADR 0019](adr/0019-check-of-the-account-and-its-key-at-activation.md)).
- **Content Security Policy.** Every page carries a policy with a new nonce for each request, set in `frontend/proxy.ts` ([ADR 0020](adr/0020-content-security-policy-with-a-nonce.md)).
- **Design.** Tailwind with local components, no UI library ([ADR 0011](adr/0011-design-system-tailwind-local-components.md)).
- **CORS.** The backend allows a single origin, `CORS_ORIGIN`. A page served from another origin cannot read the answers of the API.
- **API address.** It is defined only in `frontend/lib/api.ts`, and no code is imported between `frontend/` and `backend/src/`.

## Run the application with Docker Compose

Create `backend/.env` first (see "Environment variables"). Then, from the root of the repository:

```powershell
docker compose build
docker compose up -d
```

The first build took 1040.9 s with no cache (observed, 2026-12-16). The backend listens on http://localhost:3000 and the frontend on http://localhost:3001. Both ports are bound to `127.0.0.1`. `compose.yaml` sets `PORT`, `CORS_ORIGIN` and `DATABASE_PATH` for the backend container, and the frontend runs in production mode (`next start`), not in development mode.

The database is in the named volume `wallet-data`. `docker compose down` stops and removes the containers and keeps the volume. `docker compose down -v` also deletes the volume, so the local database is lost.

The frontend calls the API at the address given to the build argument `NEXT_PUBLIC_API_URL` (`http://localhost:3000` in `compose.yaml`). Changing it means building the frontend image again.

`compose.yaml` is for a local demo on the testnet: there is no authentication, and the private keys go in request bodies (item 7 of [backend-evolutions.md](backend-evolutions.md)). The choices are in [ADR 0026](adr/0026-docker-compose.md) and the observations in [verification.md](verification.md).

## Run the backend in a container

The lockfile and the workspace files are at the root of the repository, so the image is built from the root, with `-f` and the final dot (the build context):

```powershell
docker build -f backend/Dockerfile -t hedera-wallet .
docker run --rm --init -p 3000:3000 --env-file backend/.env hedera-wallet
```

The image does not contain the credentials: `.dockerignore` excludes the `.env` files and the `.db` files, and the two operator variables are given at run time. Without them, the application stops at startup. The image is multi-stage, runs as the user `node` and exposes port 3000. The `--init` option is needed for Ctrl+C to stop the container ([ADR 0005](adr/0005-docker-image-for-the-backend.md), item 15 of [backend-evolutions.md](backend-evolutions.md)). The container needs access to the mirror node over HTTPS ([ADR 0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)).

## Layout of the repository

```text
hedera-wallet-nestjs-nextjs/
├── backend/
│   ├── src/            NestJS source: accounts/, tokens/, topics/, hedera/, config.ts, cors.ts, main.ts
│   ├── test/           end-to-end test
│   ├── Dockerfile
│   └── package.json    and the configuration files of the backend
├── frontend/
│   ├── app/            the pages: accounts, transfer, tokens, topics
│   ├── components/
│   ├── lib/            calls to the API, active account, check of the key, token amounts
│   ├── proxy.ts        Content Security Policy with a nonce
│   ├── Dockerfile
│   ├── Dockerfile.dockerignore
│   └── package.json    and the configuration files of the frontend
├── docs/               documentation, ADRs in docs/adr/
├── .github/workflows/ci.yml
├── compose.yaml
├── CLAUDE.md
├── LICENSE
├── README.md
├── SECURITY.md
├── package.json
├── pnpm-lock.yaml
└── pnpm-workspace.yaml
```

`pnpm-workspace.yaml` lists the two members, `backend` and `frontend`. There is one lockfile, at the root.

## Other documents

- [history.md](history.md): how the project was built, lot by lot.
- [adr/README.md](adr/README.md): the index of the ADRs.
- [api.md](api.md): the routes, the responses and the errors.
- [data-model.md](data-model.md): the tables of the local database.
- [testing.md](testing.md): the tests and how to run them.
- [ci.md](ci.md): the continuous integration.
- [verification.md](verification.md): what was checked, how, and what was not tested.
- [backend-evolutions.md](backend-evolutions.md): the evolutions of the backend, item by item, with how each was checked.
- [next-steps.md](next-steps.md): the open items and the next lot.
- [archive/](archive/): the earlier text of the README, kept as a record and not updated.
