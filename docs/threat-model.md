# Threat model

This document lists what the wallet protects, who can act on it, where the trust changes and which threats follow. It is written before the security lot (lot 12) so that the decisions of that lot answer a written list of threats. It is a draft of 2026-12-18 and is revised as the lot advances.

The application is a demonstration on the Hedera testnet. The balances have no real value. The model is written as if they had, because the point of the lot is the design, not the amounts.

## Legend

- **Observed**: run or seen, on the date given.
- **From the code**: read in the code or in a file, and not run.
- **Not tested**: neither run nor seen.

Each threat has an id (T1, T2, and so on) so that the ADR and the lots can point to it.

Each threat also has a status: **Open** (nothing done yet), **In progress** (the lot that handles it is under way), **Mitigated** (handled and checked, with the date and the check in the cell of the current state) or **Accepted** (known, not handled, and recorded as such in an ADR). All the threats are Open on 2026-12-18. On 2026-12-22 (part 12b), T13 was Mitigated and T12 and T15 In progress. On 2026-12-23 (part 12b+), T12 was Mitigated. On 2026-12-24 (part 12c), T1, T2, T10 and T11 are In progress: the measures of 12c are in place and the rest of each answer belongs to 12d. On 2026-12-26 (part 12d), T1, T2 and T7 were Mitigated, T10 Accepted and T11 still In progress. On 2026-12-31 (part 12f), T4, T5 and T6 are Mitigated.

## Scope

In scope: the backend (`backend/`), the frontend (`frontend/`), `compose.yaml`, the two Dockerfiles, the CI workflow, and the two services the lot adds (an identity provider and a key vault).

Out of scope, with no decision taken on them: use on the mainnet, TLS in front of the application, backups of the data, and threats on the Hedera network itself.

## Assets

| Asset | Where it is today | Why it matters |
|---|---|---|
| Operator private key | In Vault (Transit engine), not exportable; the backend holds the public key only (part 12f) | Whoever holds it spends the operator balance and signs for the operator |
| Operator balance | The operator account | Pays every transaction fee, every paid query and the initial balance of each new account |
| Private keys of the accounts | In request bodies and in page memory only (ADR 0009); the key of a new account is returned once and not stored (ADR 0022) | Whoever holds one moves the funds and the tokens of that account |
| Local database | SQLite file, volume `wallet-data` (ADR 0026) | Holds the public data of the accounts, the tokens and the topic messages. It holds no private key |
| Secrets of the new services | The password of the administrator of Keycloak and of the demo accounts, in the root `.env` or typed on the machine (since 12d). Since 12f, the unseal key and the root token of Vault, outside the repository, and the credentials of the backend for Vault, in `backend/.env` | The administrator access of the identity provider and the unseal material and tokens of the vault |
| Supply chain | Docker base images, npm packages, GitHub Actions | A compromised component runs with the privileges of the application or of the CI |

## Actors

- **Anonymous client**: anyone who can reach the backend port. Since 12d only `GET /` accepts it.
- **Reader**: a signed-in user with the role `reader` (decision of lot 12).
- **Writer**: a signed-in user with the role `writer`.
- **Malicious or compromised writer**: a valid writer account used to spend the operator balance.
- **Compromised component**: a dependency, an image or an action that changed after it was chosen.
- **Person with access to the machine or to the volumes**: can read the files of the host and of the volumes.

## Trust boundaries

1. Browser to the frontend (page, script, CSP of ADR 0020).
2. Browser to the backend (the API, CORS with one origin).
3. Browser to the identity provider (sign-in; new in lot 12).
4. Backend to the identity provider (published keys used to check the tokens; new).
5. Backend to the vault (signature requests; new).
6. Backend to the Hedera network and to the mirror node.
7. CI and build to the registries (images, packages, actions).

## What signs and what pays today

From the code, `backend/src/accounts`, `backend/src/tokens`, `backend/src/topics` and `backend/src/hedera`.

| Route | Paid by | Signed by | Key comes from |
|---|---|---|---|
| `POST /accounts` | operator | operator | Operator key in Vault; the key of the new account is generated in the process and returned once |
| `GET /accounts/:accountId` | operator (a paid `AccountInfoQuery`) | operator | Operator key in Vault |
| `POST /accounts/transfer` | operator | sender, then operator | Sender key in the request body |
| `POST /tokens` | operator | operator (treasury and admin key) | Operator key in Vault |
| `POST /tokens/associate` | operator | account, then operator | Account key in the request body |
| `POST /tokens/transfer` | operator | sender, then operator; or the operator alone | Sender key in the request body, or operator key in Vault |
| `POST /topics`, `POST /topics/:topicId/messages` | operator | operator | Operator key in Vault |
| `GET /tokens`, `GET /topics/:topicId/messages` | nobody | nobody | Read the local database; the decimals come from the mirror node (ADR 0024) |
| `GET /` | nobody | nobody | Health check used by `compose.yaml`; stays public |

Since 12d two guards are set for the whole application (from the code): the rate limit of part 12c, then the check of the access token and of the role. Every route but `GET /` needs the role `reader` or `writer` ([api.md](api.md#sign-in-and-roles)). The identity of the caller is not stored with what it creates (T14).

## Threats

The column "Lot" is the lot of the plan where the threat is handled: 12b supply chain and CI, 12c hardening, 12d identity checks in the backend, 12e sign-in in the frontend, 12f operator key in the vault, 12g keys of the accounts in the vault and owner of each record.

| Id | Threat | Current state | Planned answer | Lot | Status |
|---|---|---|---|---|---|
| T1 | An anonymous client spends the operator balance | Since 12c the DTOs set maximums: 10 HBAR of initial balance, 100 HBAR for a transfer, 1000000000 for the supply and the transfer of a token, 100 bytes for a name, a symbol and a memo, 1024 bytes for a message (`request-limits.spec.ts`, run on 2026-12-24). Each route that makes the operator pay accepts 10 requests per minute. Observed on 2026-12-24, with the Compose stack: an initial balance of 11 HBAR is refused. Since 12d every route that creates or sends needs a token with the role `writer`, so an anonymous client cannot spend (e2e tests; by hand with real tokens on 2026-12-25 and 2026-12-26). A signed-in `writer` can still spend within the limits. Since 12f a `writer` can also send the tokens that the operator holds, without a key (`POST /tokens/transfer` without a sender). This route does not send HBAR | Sign-in and roles; upper bounds in the DTO | 12c, 12d | Mitigated |
| T2 | Paid reads drain the operator balance | `GET /accounts/:accountId` makes a paid query: 0.00119243 ℏ per call, observed (item 19 of [backend-evolutions.md](backend-evolutions.md)). Reading a raw hex key also runs a paid query to find its type (`read-private-key.ts`, from the code). Since 12c the route accepts 10 requests per minute and per client address (e2e test, 2026-12-24). Since 12d the reads need the role `reader` (e2e tests; `GET /tokens` by hand on 2026-12-25 and 2026-12-26: 401 without a token) | Role `reader` for the read; rate limit | 12c, 12d | Mitigated |
| T3 | A private key sent in a request body is exposed | The sender key of a transfer and the account key of an association are in the body (from the code). The Compose stack serves HTTP (comment in `compose.yaml`). A proxy, a log or a browser extension that sees the body sees the key. Not tested | Not removed by the key model chosen first (the operator key in the vault): it is removed by lot 12g for the accounts created in the vault. For the accounts whose key stays typed, the exposure remains and is recorded in the ADR | 12g | Open |
| T4 | The operator key is read from the host or the process | Since 12f the key is created in Vault and is not exportable: the backend holds the public key and asks Vault for each signature (`vault-signer.ts`). Observed on 2026-12-31: an account creation and a paid query signed by Vault on the testnet, with no private key of the operator in `backend/.env`. That file now holds the credentials of Vault (T5) | The key is created in the vault and never leaves it; the backend asks the vault to sign | 12f | Mitigated |
| T5 | The vault is used to sign without the backend | Since 12f the policy `backend` gives `update` on the signing path and `read` on the key, for this key only, and the backend logs in with AppRole. Observed on 2026-12-30 with these credentials: signing and reading answered 200; export, change of the settings and list of the engines answered 403; rotation is denied. A file audit device is on (its content was not read). What remains: whoever holds the two credentials and reaches an unsealed Vault can have any transaction signed, and the `secret_id` does not expire | A policy limited to the signing path of one key, a restricted way of logging in for the backend, and an audit log of the vault | 12f | Mitigated |
| T6 | The vault loses its keys or cannot be opened | Since 12f Vault keeps its data in the volume `vault-data`, and the unseal steps are in [getting-started.md](getting-started.md#vault). Observed on 2026-12-31: with Vault sealed, the page showed "Vault is sealed or unavailable" (503 in `hedera-exception.filter.spec.ts`); after the unseal, the same request succeeded without a restart of the backend. What remains: `docker compose down -v` deletes the key, and there is no backup | Persistent storage in its own volume; the unseal procedure written down; the error mapped | 12f | Mitigated |
| T7 | A token is accepted when it should not be | Since 12d the backend checks the signature with the published keys of Keycloak, the algorithm (RS256 only), the issuer, the audience and the expiry (`token-verifier.spec.ts`), and a route without a rule is closed, with a test that compares the rule of every route with a list (`access.e2e-spec.ts`). The audience `hedera-wallet-api` is added by the client of the realm. The refusals were tested with tokens made by the tests. On 2026-12-26, two tokens of Keycloak were also refused with 401: an expired one, and one of the client `admin-cli` of the same realm (the answer does not name the failed check). A wrong issuer, signature or algorithm was tried with tokens made by the tests only | Checks with the published keys of the identity provider; tests with real tokens; a test that fails when a route has no rule | 12d | Mitigated |
| T8 | A token or a key is stolen from the browser | Keys live in page memory and are forgotten after 5 minutes without activity (ADR 0009, ADR 0010). Since 12e the sign-in token is kept in the memory of the page only, and it is forgotten at a reload (`frontend/lib/user-manager.ts`). A script that runs in the page could still read it | Token in memory only; the CSP allows the identity provider in `connect-src` | 12e | Mitigated |
| T9 | Cross-origin or script injection | CORS accepts one origin from the configuration (`cors.ts`). The CSP uses a nonce (ADR 0020). CORS is not a protection against a client that is not a browser | Unchanged, apart from the identity provider in `connect-src`, added in 12e (`proxy.spec.ts`) | 12e | Mitigated |
| T10 | Information given to an attacker | Since 12c the responses carry no `X-Powered-By` header (`powered-by.ts`, e2e test; observed on 2026-12-24 with the Compose stack). Swagger is served on `/api` in every case (`main.ts`, from the code): it stays served (decided in 12d, note on ADR 0027): the page shows the routes to anyone who reaches the port, and a protected route still needs a token. The backend listens on `0.0.0.0` (`main.ts`); `compose.yaml` publishes the ports on `127.0.0.1` only | Remove the header or add `helmet`; decide where Swagger is served | 12c, 12d | Accepted |
| T11 | Guessing passwords or flooding a route | Since 12c: 10 requests per minute on each route that makes the operator pay, 60 on the two other reads, none on `GET /`, counted for each route and client address and kept in memory (`@nestjs/throttler` 6.8.0, `rate-limit.ts`, e2e tests). Observed on 2026-12-24 with the Compose stack: a 429 after ten requests on `POST /accounts/transfer`. Which address the backend sees behind Docker or a proxy was not checked. Since 12d a refused request counts too. Since 2026-12-29 the realm file turns on the brute force detection of Keycloak, with a temporary lock after 5 failures ([verification.md](verification.md), 12.72) | A rate limit on the API; settings of the identity provider checked | 12c, 12d | Mitigated |
| T12 | A compromised image, package or action | Both Dockerfiles start from `node:22.24.0-trixie-slim` pinned by digest, and their first line `# syntax` is pinned by digest. On 2026-12-23 the base image was moved from `bookworm-slim`, because the prebuilt binary of `sqlite3` 6.0.1 asks for `glibc` 2.38 and Debian 12 has 2.36. The three actions of `ci.yml` are pinned to a full commit and the checkouts set `persist-credentials: false`. `.github/dependabot.yml` is on `main` (item 41). Dependabot opened eight pull requests (#21 to #28) on 2026-12-22; observed on 2026-12-23: six were merged and the two for Node.js 26 were left open. The 58 alerts of 2026-12-21 became 30 on the lockfile of the branch `fix/dependency-alerts` (`pnpm audit`, none critical), and the application created an account, a topic and a message on the testnet with the new versions. The 30 remaining alerts are accepted one by one in [known-vulnerabilities.md](known-vulnerabilities.md); on GitHub, read on 2026-12-24 after the merge: 30 open and 37 closed (the open alerts were not compared one by one with the register) | Images fixed by digest; Dependabot on packages, images and actions; a register of the accepted alerts | 12b, 12b+ | Mitigated |
| T13 | The stack is never started in the CI | The job `stack` of `ci.yml` creates a throwaway `backend/.env` (a public key generated by the SDK, fake credentials of Vault and the account `0.0.1`; changed in 12f; passed on 2027-01-01 on pull request #43), starts the stack with `docker compose up -d --build` and waits for the backend on `/` and for the frontend home page. Observed on 2026-12-21, on the page of run #104: the job succeeded in 2 min 1 s. Since 12d the job also calls `GET /tokens`, which reads the database, without a token (401) and with the token of a reader (200) (run #147, success, 2026-12-25). A failure of the job was not provoked | A job that starts the stack with throwaway values and checks the backend health check and the frontend home page | 12b | Mitigated |
| T14 | Nobody can say who did a paid action | The rows of the accounts, tokens, topics and messages have no owner column (from the code) | An owner on the four kinds of record, added once, in lot 12g. Until then the gap is known and written in the ADR | 12g | Open |
| T15 | The repository settings do not protect `main` | Read on screenshots, 2026-12-21: Dependabot alerts and security updates, secret scanning with push protection, and CodeQL (default setup) are on, and the ruleset `protect-main` on `main` is active (no deletion, no force push, a pull request, the checks `test`, `docker` and `stack`, empty bypass list). CodeQL ran on 2026-12-21 and on 2026-12-22. That the ruleset refuses a push or a merge was still not seen on 2026-12-24. The four CodeQL alerts, all in a test file, were dismissed on 2026-12-23 with the reason "used in tests" and a comment, read on screenshots (see [ci.md](ci.md)) | Set in the GitHub interface; checked read-only when asked | outside the code | In progress |
| T16 | An account with a secp256k1 key cannot be held in the vault | The key types of the vault's signing engine listed in its documentation are Ed25519, ECDSA on the NIST curves and RSA; secp256k1 is not listed. The test account `0.0.6101287` is an ECDSA account (Not tested end to end) | The accounts of that type keep their typed key; the ADR records the gap | 12g | Open |

## Decisions already taken for lot 12

- Order of work: this model and ADR 0027 first, with no code, then the supply chain, the hardening, the checks in the backend, the sign-in, the operator key and the keys of the accounts.
- Authentication with an identity provider (Keycloak), with two roles, `reader` and `writer`. `GET /` stays public.
- The operator key lives in a vault (HashiCorp Vault, Transit engine, Ed25519 key), persistent, in its own volume. The operator account is a new account whose key is created in the vault.
- No owner column before lot 12g.
- Swagger stays served on `/api` (decided in part 12d).
- Parts 12d and 12e reach `main` together.
- The sign-in token is kept in the memory of the page only (part 12e).
- Upper bounds, rate limit and item 38 are lot 12c.
- Vault has one unseal share, kept outside the repository, and is unsealed by hand after each restart (part 12f).

## Not decided

- Whether TLS is put in front of the stack.

## Not tested

- How many nodes a testnet transaction targets. The script of part 12f counted 7 signing requests for a transfer and 9 for a paid query (2026-12-30); why was not checked.
- Revoking a `secret_id`, and a first setup of Vault in one go from an empty clone.
- That OpenBao, the open source fork of the vault, behaves like it for Ed25519 signing; it was not considered further.
- That the ruleset `protect-main` refuses a push or a merge (the settings were read on 2026-12-21, the enforcement was not seen).
