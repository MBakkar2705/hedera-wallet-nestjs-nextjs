# Getting started

How to install, configure and run the wallet on the Hedera testnet. Use testnet accounts only.

## Prerequisites

- **Node.js 22, version 22.12 or later.** Node.js 22 is the version used by the CI (`.github/workflows/ci.yml`) and by the Docker images (`backend/Dockerfile` and `frontend/Dockerfile`). The backend is compiled to CommonJS and loads `jose`, an ES module, with `require`, which needs 22.12. The repository does not declare a minimum version.
- **pnpm 10.11.0**, the version fixed by `packageManager` in the root `package.json`. With Corepack: `corepack enable`.
- **A funded Hedera testnet account**, used once to create the operator account whose key lives in Vault (see [Vault](#vault)).
- **Keycloak 26.8.4**, the identity provider: with Docker, or from its archive with a JDK 21 (see [Keycloak](#keycloak)).
- **Docker**, with the `docker compose` command, to run Vault, and Keycloak, the backend and the frontend in containers. Keycloak can also run from its archive, without Docker.

## Install and run

Set up Vault and `backend/.env` first (see [Vault](#vault)), then, from the root of the repository:

```powershell
pnpm install
pnpm run start
```

`pnpm run start` runs the `start` script of the backend (`nest start`). The backend listens on http://localhost:3000 and Swagger is on http://localhost:3000/api. In a second terminal, start the frontend:

```powershell
pnpm --filter frontend dev
```

The frontend listens on http://localhost:3001.

Every route of the backend except `GET /` asks for a token of Keycloak, so Keycloak has to run too (see [Keycloak](#keycloak)). The frontend signs the user in with Keycloak, with the button **Sign in** of the header (see [The frontend](#the-frontend)).

## Environment variables

The backend reads `backend/.env`. `dotenv` reads the file from the folder where the backend starts. With `pnpm run start`, that is `backend/`. Create it from the template, then fill in your own testnet values:

```powershell
copy backend\.env.example backend\.env
```

| Variable | Required | Default | Effect |
|---|---|---|---|
| `HEDERA_ACCOUNT_ID` | yes | | The operator account. It pays the fees of what the backend sends. |
| `HEDERA_PUBLIC_KEY` | yes | | The public key of the operator account, in base64. Not a secret. |
| `VAULT_ROLE_ID` | yes | | With `VAULT_SECRET_ID`, the access of the backend to Vault. A secret. |
| `VAULT_SECRET_ID` | yes | | See `VAULT_ROLE_ID`. A secret. |
| `VAULT_ADDR` | no | `http://127.0.0.1:8200` | The address of Vault. `compose.yaml` sets it for the backend container. |
| `CORS_ORIGIN` | no | `http://localhost:3001` | The one origin allowed to call the API from a browser. An empty value gives the default. |
| `PORT` | no | `3000` | The port of the API. A value that is not an integer between 1 and 65535 stops the application at startup with `Invalid PORT "..."`. An empty value gives the default. |
| `DATABASE_PATH` | no | `hedera-wallet.db` | The SQLite file. A relative path is relative to the folder the backend is started from (`backend/` with `pnpm run start`). An empty value gives the default. |
| `MIRROR_NODE_URL` | no | `https://testnet.mirrornode.hedera.com` | The mirror node that gives the decimals of the tokens ([ADR 0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)). An empty value gives the default. |
| `AUTH_ISSUER` | no | `http://localhost:8180/realms/hedera-wallet` | The address that the tokens must carry as their issuer. An empty value gives the default. |
| `AUTH_AUDIENCE` | no | `hedera-wallet-api` | The audience that the tokens must carry. An empty value gives the default. |
| `AUTH_JWKS_URL` | no | the issuer followed by `/protocol/openid-connect/certs` | Where the backend reads the public keys of Keycloak. `compose.yaml` sets it for the backend container. |

If `HEDERA_ACCOUNT_ID`, `HEDERA_PUBLIC_KEY`, `VAULT_ROLE_ID` or `VAULT_SECRET_ID` is missing or empty, the application stops at startup with `Missing environment variable(s): ` followed by the names of the missing ones. `HEDERA_PRIVATE_KEY`, `OPERATOR_ID` and `OPERATOR_KEY` are no longer read ([ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md), [ADR 0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md)).

The frontend has two variables. A `NEXT_PUBLIC_` variable is readable by any visitor of the site: only these two public addresses go there, never a secret.

| Variable | Default | Read in | Effect |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000` | `frontend/lib/api.ts` | The address of the API. It has to be set when `PORT` is changed. In the Docker image, it is the build argument of the same name ([ADR 0026](adr/0026-docker-compose.md)). |
| `NEXT_PUBLIC_AUTH_AUTHORITY` | `http://localhost:8180/realms/hedera-wallet` | `frontend/lib/auth-config.ts` | The address of the realm of Keycloak. It has to be the value of `AUTH_ISSUER`. From the code: the Dockerfile of the frontend declares no build argument for it, so the image holds the default. |

The observations made on these variables (commands, dates, results) are in items 9 and 10 of [backend-evolutions.md](backend-evolutions.md) and in the notes of [ADR 0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md). The choice of the variables is in [ADR 0007](adr/0007-environment-variables.md).

## Keycloak

Keycloak holds the accounts of the users and gives the tokens that the backend checks ([ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md)). The file [`identity/hedera-wallet-realm.json`](../identity/hedera-wallet-realm.json) describes the realm `hedera-wallet`. It holds no password and no account.

| What | Value |
|---|---|
| Roles | `reader` can read. `writer` can read, create and send. |
| Client `hedera-wallet-trial` | For trials by hand only: a name and a password give a token. It adds the audience `hedera-wallet-api`. |
| Client `hedera-wallet-frontend` | The sign-in of the web interface: a public client, authorization code with PKCE, back to `http://localhost:3001`. It adds the audience `hedera-wallet-api`. |
| Demo accounts | `reader-demo` and `writer-demo`. They are created after the start, with a password chosen on the machine. |
| Wrong passwords | After 5 failures the account is locked for a time, then opens again by itself. The message is the one of a wrong password. |
| Address | http://localhost:8180, and the console on http://localhost:8180/admin |

It runs in development mode (`start-dev`), over HTTP, for a demonstration only. Both ways below use the port 8180, so only one Keycloak runs at a time.

### With Docker

Create a file `.env` at the root of the repository with two values of your own. It is ignored by Git, and `docker compose` stops if one of them is missing.

| Variable | Effect |
|---|---|
| `KC_BOOTSTRAP_ADMIN_PASSWORD` | The password of the administrator `admin` of Keycloak. |
| `DEMO_USER_PASSWORD` | The password of `reader-demo` and `writer-demo`. |

The service `keycloak` of `compose.yaml` imports the realm, and the service `keycloak-init` creates the two accounts and stops. `docker compose up -d --build` starts them with the backend and the frontend. To start Keycloak alone, with the backend run on the machine:

```powershell
docker compose up -d keycloak keycloak-init
```

A realm that exists already is not imported again. After a change of the realm file, remove the two containers of Keycloak and create them again, which also creates the demo accounts again:

```powershell
docker compose rm -sf keycloak keycloak-init
docker compose up -d keycloak keycloak-init
```

A Keycloak from its archive that already holds the realm does not get a client added later to the file.

### Without Docker (Windows)

Download `keycloak-26.8.4.zip` from the releases of Keycloak and the `.zip` archive of a JDK 21 (Eclipse Temurin, Windows x64), and extract both into `$HOME\tools`. Nothing is installed, and the Java of the machine is not changed. The folder name of the JDK below is the one of the version that was used.

Choose the password of the administrator. It is typed hidden. Paste this line alone:

```powershell
$env:KC_BOOTSTRAP_ADMIN_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Keycloak admin password' -AsSecureString)).Password
```

Then, from the root of the repository, copy the realm and start Keycloak in a new window:

```powershell
$jdk = "$HOME\tools\jdk-21.0.13+9"
$kc = "$HOME\tools\keycloak-26.8.4"
New-Item -ItemType Directory -Force "$kc\data\import" | Out-Null
Copy-Item .\identity\hedera-wallet-realm.json "$kc\data\import\" -Force
$cmd = "`$env:JAVA_HOME = '$jdk'; `$env:KC_BOOTSTRAP_ADMIN_USERNAME = 'admin'; & '$kc\bin\kc.bat' start-dev --import-realm --http-port=8180 --http-host=127.0.0.1 --hostname=http://localhost:8180"
Start-Process powershell -ArgumentList "-NoExit -Command `"$cmd`""
```

When the new window shows `started in`, create the two accounts from the first window. The first command asks for the password of the administrator:

```powershell
$env:JAVA_HOME = "$HOME\tools\jdk-21.0.13+9"
$kcadm = "$HOME\tools\keycloak-26.8.4\bin\kcadm.bat"
$cfg = "$env:TEMP\kcadm.config"
& $kcadm config credentials --server http://localhost:8180 --realm master --user admin --config $cfg
```

```powershell
& $kcadm create users -r hedera-wallet -s username=reader-demo -s enabled=true -s email=reader-demo@example.com -s emailVerified=true -s firstName=Reader -s lastName=Demo --config $cfg
& $kcadm add-roles -r hedera-wallet --uusername reader-demo --rolename reader --config $cfg
& $kcadm create users -r hedera-wallet -s username=writer-demo -s enabled=true -s email=writer-demo@example.com -s emailVerified=true -s firstName=Writer -s lastName=Demo --config $cfg
& $kcadm add-roles -r hedera-wallet --uusername writer-demo --rolename writer --config $cfg
```

Give each account a password. Run these two lines one at a time, since each one asks for it:

```powershell
& $kcadm set-password -r hedera-wallet --username reader-demo --config $cfg
```

```powershell
& $kcadm set-password -r hedera-wallet --username writer-demo --config $cfg
```

Then remove the session of the administrator with `Remove-Item $cfg`. An account can also be created in the console: fill in the user name, the email, the first name and the last name, set "Email verified", set a password with "Temporary" off, and assign the role `reader` or `writer`. Ctrl+C in the window of Keycloak stops it.

### Get a token and call the API

```powershell
$pw = [Net.NetworkCredential]::new('', (Read-Host 'Demo password' -AsSecureString)).Password
```

```powershell
$token = (Invoke-RestMethod -Method Post -Uri http://localhost:8180/realms/hedera-wallet/protocol/openid-connect/token -Body @{ grant_type='password'; client_id='hedera-wallet-trial'; username='reader-demo'; password=$pw }).access_token
curl.exe -s -H "Authorization: Bearer $token" http://localhost:3000/tokens
```

In Swagger, the button "Authorize" takes the token. `$token | Set-Clipboard` copies it without showing it. A token is short-lived, and it must not be pasted in a message or a file.

## Vault

Vault keeps the key of the operator account (Transit engine, Ed25519). The key is created inside Vault and is not exportable: the backend asks Vault for each signature ([ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md)). The service `vault` of `compose.yaml` runs it, with its data in the volume `vault-data`. It was set up with Docker only.

The unseal key and the root token are secrets: keep them outside the repository, and never paste them in a message or in a file of the project.

### First setup

Once, from the root of the repository.

1. In `backend/.env`, set `HEDERA_ACCOUNT_ID` and `HEDERA_PRIVATE_KEY` to a funded testnet account. It pays for the creation of the operator account.
2. Run `pnpm install`, then start, initialize and unseal Vault. The unseal key and the root token are shown once.

```powershell
docker compose up -d vault
docker compose exec vault vault operator init -key-shares=1 -key-threshold=1
docker compose exec vault vault operator unseal
```

3. Create the key and the operator account. The number is the HBAR of the new account. The script asks for the root token.

```powershell
cd backend
node --env-file=.env scripts/create-vault-operator.mjs 100
cd ..
```

4. Give the backend its limited access and turn on the audit log. The script asks for the root token and prints `VAULT_ROLE_ID` and `VAULT_SECRET_ID`.

```powershell
docker compose exec vault sh /vault/setup-backend-access.sh
```

5. Edit `backend/.env`:
   - replace the value of `HEDERA_ACCOUNT_ID` with the new account ID printed at step 3;
   - add `HEDERA_PUBLIC_KEY`, printed at step 3;
   - add `VAULT_ROLE_ID` and `VAULT_SECRET_ID`, printed at step 4;
   - remove `HEDERA_PRIVATE_KEY`.

Each step was run on its own, not in one go from an empty clone.

### After each restart

Vault is sealed after every restart of its container, and signs nothing until it is unsealed:

```powershell
docker compose up -d vault
docker compose exec vault vault operator unseal
```

The backend starts even when Vault is sealed. A route that needs the signature of the operator then answers 503 with `Vault is sealed or unavailable`. Once Vault is unsealed, the route works again without a restart of the backend (observed, 2026-12-31).

`docker compose down` keeps the volumes. `docker compose down -v` deletes them: the key is lost, the operator account can no longer sign, and the first setup has to be done again.

The choices made for development, and what production would use instead, are in [ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md).

## The frontend

The frontend is a Next.js application in `frontend/`, a member of the pnpm workspace ([ADR 0008](adr/0008-frontend-integration-in-the-repository.md), [ADR 0012](adr/0012-backend-and-frontend-in-sibling-folders.md)). It has four screens: `/accounts`, `/transfer`, `/tokens` and `/topics`.

Scripts of `frontend/package.json`: `dev` (port 3001), `build`, `start` (port 3001), `lint`, `format`, `format:check`, `test` and `test:cov`. The tests are described in [testing.md](testing.md).

- **Sign-in.** Authorization code with PKCE, through `oidc-client-ts`. The token is kept in the memory of the page only and renewed before it expires: a reload of the page asks to sign in again. During the redirect to Keycloak, the library keeps the state of the request in `localStorage`; it holds no token. Every page but the home page asks to sign in. A reader does not see the forms that create or send; the refusal itself is made by the backend. Signing out ends the session at Keycloak and forgets the active account.
- **Active account.** The user activates an account (account ID and private key) on `/accounts`. It is held in memory only: never in `localStorage`, `sessionStorage`, cookies, URLs or logs ([ADR 0009](adr/0009-private-keys-in-the-frontend.md), [ADR 0010](adr/0010-active-account-in-memory.md)). On activation, the page checks in the browser that the private key belongs to the account, and the key is not sent ([ADR 0019](adr/0019-check-of-the-account-and-its-key-at-activation.md)).
- **Content Security Policy.** Every page carries a policy with a new nonce for each request, set in `frontend/proxy.ts` ([ADR 0020](adr/0020-content-security-policy-with-a-nonce.md)). The page may call the API and Keycloak, and nothing else outside itself.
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

The database is in the named volume `wallet-data`. `docker compose down` stops and removes the containers and keeps the volumes. `docker compose down -v` also deletes them, so the local database and the key of Vault are lost.

The frontend calls the API at the address given to the build argument `NEXT_PUBLIC_API_URL` (`http://localhost:3000` in `compose.yaml`). Changing it means building the frontend image again.

The stack also starts Keycloak on http://localhost:8180 and needs the root `.env` of [Keycloak](#with-docker).

`compose.yaml` is for a local demo on the testnet: Keycloak runs in development mode, everything goes over HTTP, Vault included, and the private keys go in request bodies (item 7 of [backend-evolutions.md](backend-evolutions.md)). The choices are in [ADR 0026](adr/0026-docker-compose.md) and the observations in [verification.md](verification.md).

## Run the backend in a container

The lockfile and the workspace files are at the root of the repository, so the image is built from the root, with `-f` and the final dot (the build context):

```powershell
docker build -f backend/Dockerfile -t hedera-wallet .
docker run --rm --init -p 3000:3000 --env-file backend/.env hedera-wallet
```

From the code and not tested: a container started this way looks for the keys of Keycloak on its own `localhost`, so it would answer 503 on every route but `GET /`. `AUTH_JWKS_URL` has to give an address of Keycloak that the container can reach. `VAULT_ADDR` has to give an address of Vault too.

The image does not contain the credentials: `.dockerignore` excludes the `.env` files and the `.db` files, and the operator variables and the access to Vault are given at run time. Without them, the application stops at startup. The image is multi-stage, runs as the user `node` and exposes port 3000. The `--init` option is needed for Ctrl+C to stop the container ([ADR 0005](adr/0005-docker-image-for-the-backend.md), item 15 of [backend-evolutions.md](backend-evolutions.md)). The container needs access to the mirror node over HTTPS ([ADR 0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)).

## Layout of the repository

```text
hedera-wallet-nestjs-nextjs/
├── backend/
│   ├── src/            NestJS source: accounts/, tokens/, topics/, hedera/, auth/, config.ts, cors.ts, main.ts
│   ├── test/           end-to-end tests
│   ├── scripts/        the operator key in Vault: creation and check of the access
│   ├── Dockerfile
│   └── package.json    and the configuration files of the backend
├── frontend/
│   ├── app/            the pages: accounts, transfer, tokens, topics, auth/callback
│   ├── components/
│   ├── lib/            calls to the API, sign-in and roles, active account, check of the key, token amounts
│   ├── proxy.ts        Content Security Policy with a nonce
│   ├── Dockerfile
│   ├── Dockerfile.dockerignore
│   └── package.json    and the configuration files of the frontend
├── docs/               documentation, ADRs in docs/adr/
├── identity/           the realm of Keycloak and the script of the demo accounts
├── vault/              the configuration, the policy and the setup script of Vault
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
