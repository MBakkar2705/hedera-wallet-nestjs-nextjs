# Threat model

This document lists what the wallet protects, who can act on it, where the trust changes and which threats follow. It is written before the security lot (lot 12) so that the decisions of that lot answer a written list of threats. It is a draft of 2026-12-18 and is revised as the lot advances.

The application is a demonstration on the Hedera testnet. The balances have no real value. The model is written as if they had, because the point of the lot is the design, not the amounts.

## Legend

- **Observed**: run or seen, on the date given.
- **From the code**: read in the code or in a file, and not run.
- **Not tested**: neither run nor seen.

Each threat has an id (T1, T2, and so on) so that the ADR and the lots can point to it.

Each threat also has a status: **Open** (nothing done yet), **In progress** (the lot that handles it is under way), **Mitigated** (handled and checked, with the date and the check in the cell of the current state) or **Accepted** (known, not handled, and recorded as such in an ADR). All the threats are Open on 2026-12-18. On 2026-12-22 (part 12b), T13 was Mitigated and T12 and T15 In progress. On 2026-12-23 (part 12b+), T12 was Mitigated. On 2026-12-24 (part 12c), T1, T2, T10 and T11 are In progress: the measures of 12c are in place and the rest of each answer belongs to 12d.

## Scope

In scope: the backend (`backend/`), the frontend (`frontend/`), `compose.yaml`, the two Dockerfiles, the CI workflow, and the two services the lot adds (an identity provider and a key vault).

Out of scope, with no decision taken on them: use on the mainnet, TLS in front of the application, backups of the data, and threats on the Hedera network itself.

## Assets

| Asset | Where it is today | Why it matters |
|---|---|---|
| Operator private key | `HEDERA_PRIVATE_KEY` in `backend/.env`, then in the memory of the backend process (`backend/src/hedera/hedera-client.ts`, from the code) | Whoever holds it spends the operator balance and signs for the operator |
| Operator balance | The operator account | Pays every transaction fee, every paid query and the initial balance of each new account |
| Private keys of the accounts | In request bodies and in page memory only (ADR 0009); the key of a new account is returned once and not stored (ADR 0022) | Whoever holds one moves the funds and the tokens of that account |
| Local database | SQLite file, volume `wallet-data` (ADR 0026) | Holds the public data of the accounts, the tokens and the topic messages. It holds no private key |
| Secrets of the new services | Not yet existing | The administrator access of the identity provider and the unseal material and tokens of the vault |
| Supply chain | Docker base images, npm packages, GitHub Actions | A compromised component runs with the privileges of the application or of the CI |

## Actors

- **Anonymous client**: anyone who can reach the backend port. Today every route accepts it.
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
| `POST /accounts` | operator | operator | Operator key of the process; the key of the new account is generated in the process and returned once |
| `GET /accounts/:accountId` | operator (a paid `AccountInfoQuery`) | operator | Operator key of the process |
| `POST /accounts/transfer` | operator | sender, then operator | Sender key in the request body |
| `POST /tokens` | operator | operator (treasury and admin key) | Operator key of the process |
| `POST /tokens/associate` | operator | account, then operator | Account key in the request body |
| `POST /tokens/transfer` | operator | sender, then operator | Sender key in the request body |
| `POST /topics`, `POST /topics/:topicId/messages` | operator | operator | Operator key of the process |
| `GET /tokens`, `GET /topics/:topicId/messages` | nobody | nobody | Read the local database; the decimals come from the mirror node (ADR 0024) |
| `GET /` | nobody | nobody | Health check used by `compose.yaml`; stays public |

No route reads an identity (from the code). The only guard is the rate limit of part 12c, set for the whole application.

## Threats

The column "Lot" is the lot of the plan where the threat is handled: 12b supply chain and CI, 12c hardening, 12d identity checks in the backend, 12e sign-in in the frontend, 12f operator key in the vault, 12g keys of the accounts in the vault and owner of each record.

| Id | Threat | Current state | Planned answer | Lot | Status |
|---|---|---|---|---|---|
| T1 | An anonymous client spends the operator balance | Since 12c the DTOs set maximums: 10 HBAR of initial balance, 100 HBAR for a transfer, 1000000000 for the supply and the transfer of a token, 100 bytes for a name, a symbol and a memo, 1024 bytes for a message (`request-limits.spec.ts`, run on 2026-12-24). Each route that makes the operator pay accepts 10 requests per minute. Observed on 2026-12-24, with the Compose stack: an initial balance of 11 HBAR is refused. Nothing requires an identity, so an anonymous client can still spend: up to 100 HBAR of initial balances per minute and per client address, plus the fees of the paid routes | Sign-in and roles; upper bounds in the DTO | 12c, 12d | In progress |
| T2 | Paid reads drain the operator balance | `GET /accounts/:accountId` makes a paid query: 0.00119243 ℏ per call, observed (item 19 of [backend-evolutions.md](backend-evolutions.md)). Reading a raw hex key also runs a paid query to find its type (`read-private-key.ts`, from the code). Since 12c the route accepts 10 requests per minute and per client address (e2e test, 2026-12-24). No identity is required | Role `reader` for the read; rate limit | 12c, 12d | In progress |
| T3 | A private key sent in a request body is exposed | The sender key of a transfer and the account key of an association are in the body (from the code). The Compose stack serves HTTP (comment in `compose.yaml`). A proxy, a log or a browser extension that sees the body sees the key. Not tested | Not removed by the key model chosen first (the operator key in the vault): it is removed by lot 12g for the accounts created in the vault. For the accounts whose key stays typed, the exposure remains and is recorded in the ADR | 12g | Open |
| T4 | The operator key is read from the host or the process | The key is in `backend/.env` and in process memory (from the code). Anyone who reads the file or the memory signs as the operator | The key is created in the vault and never leaves it; the backend asks the vault to sign | 12f | Open |
| T5 | The vault is used to sign without the backend | A token able to call the signing path of the vault signs for the operator. The exact capability needed by the policy was not confirmed (Not tested) | A policy limited to the signing path of one key, a restricted way of logging in for the backend, and an audit log of the vault | 12f | Open |
| T6 | The vault loses its keys or cannot be opened | A vault in development mode loses everything at each restart, while the SQLite volume keeps the accounts. The decision taken is a persistent vault, which must be unsealed after each restart. If it is sealed, signing fails and the error is not mapped by the exception filter (ADR 0014, from the code), so it would be a 500 | Persistent storage in its own volume; the unseal procedure written down; the error mapped | 12f | Open |
| T7 | A token is accepted when it should not be | Not yet existing. The points known to fail in practice: the issuer, the audience, the expiry and the signing algorithm must all be checked, and the identity provider gives a default audience that is not the API | Checks with the published keys of the identity provider; tests with real tokens; a test that fails when a route has no rule | 12d | Open |
| T8 | A token or a key is stolen from the browser | Keys live in page memory and are forgotten after 5 minutes without activity (ADR 0009, ADR 0010). Where the sign-in token is kept is not decided | To decide in 12e; the CSP must allow the identity provider in `connect-src` | 12e | Open |
| T9 | Cross-origin or script injection | CORS accepts one origin from the configuration (`cors.ts`). The CSP uses a nonce (ADR 0020). CORS is not a protection against a client that is not a browser | Unchanged, apart from the identity provider in `connect-src` | 12e | Open |
| T10 | Information given to an attacker | Since 12c the responses carry no `X-Powered-By` header (`powered-by.ts`, e2e test; observed on 2026-12-24 with the Compose stack). Swagger is served on `/api` in every case (`main.ts`, from the code): it was kept in 12c, to be decided in 12d. The backend listens on `0.0.0.0` (`main.ts`); `compose.yaml` publishes the ports on `127.0.0.1` only | Remove the header or add `helmet`; decide where Swagger is served | 12c, 12d | In progress |
| T11 | Guessing passwords or flooding a route | Since 12c: 10 requests per minute on each route that makes the operator pay, 60 on the two other reads, none on `GET /`, counted for each route and client address and kept in memory (`@nestjs/throttler` 6.8.0, `rate-limit.ts`, e2e tests). Observed on 2026-12-24 with the Compose stack: a 429 after ten requests on `POST /accounts/transfer`. Which address the backend sees behind Docker or a proxy was not checked. The settings of the identity provider against guessing were not looked at | A rate limit on the API; settings of the identity provider checked | 12c, 12d | In progress |
| T12 | A compromised image, package or action | Both Dockerfiles start from `node:22.24.0-trixie-slim` pinned by digest, and their first line `# syntax` is pinned by digest. On 2026-12-23 the base image was moved from `bookworm-slim`, because the prebuilt binary of `sqlite3` 6.0.1 asks for `glibc` 2.38 and Debian 12 has 2.36. The three actions of `ci.yml` are pinned to a full commit and the checkouts set `persist-credentials: false`. `.github/dependabot.yml` is on `main` (item 41). Dependabot opened eight pull requests (#21 to #28) on 2026-12-22; observed on 2026-12-23: six were merged and the two for Node.js 26 were left open. The 58 alerts of 2026-12-21 became 30 on the lockfile of the branch `fix/dependency-alerts` (`pnpm audit`, none critical), and the application created an account, a topic and a message on the testnet with the new versions. The 30 remaining alerts are accepted one by one in [known-vulnerabilities.md](known-vulnerabilities.md); on GitHub, read on 2026-12-24 after the merge: 30 open and 37 closed (the open alerts were not compared one by one with the register) | Images fixed by digest; Dependabot on packages, images and actions; a register of the accepted alerts | 12b, 12b+ | Mitigated |
| T13 | The stack is never started in the CI | The job `stack` of `ci.yml` creates a throwaway `backend/.env` (a key generated by the SDK, the account `0.0.1`), starts the stack with `docker compose up -d --build` and waits for the backend on `/` and for the frontend home page. Observed on 2026-12-21, on the page of run #104: the job succeeded in 2 min 1 s. The check is of level 1: no API call that reads the database (to be examined in 12d). A failure of the job was not provoked | A job that starts the stack with throwaway values and checks the backend health check and the frontend home page | 12b | Mitigated |
| T14 | Nobody can say who did a paid action | The rows of the accounts, tokens, topics and messages have no owner column (from the code) | An owner on the four kinds of record, added once, in lot 12g. Until then the gap is known and written in the ADR | 12g | Open |
| T15 | The repository settings do not protect `main` | Read on screenshots, 2026-12-21: Dependabot alerts and security updates, secret scanning with push protection, and CodeQL (default setup) are on, and the ruleset `protect-main` on `main` is active (no deletion, no force push, a pull request, the checks `test`, `docker` and `stack`, empty bypass list). CodeQL ran on 2026-12-21 and on 2026-12-22. That the ruleset refuses a push or a merge was still not seen on 2026-12-24. The four CodeQL alerts, all in a test file, were dismissed on 2026-12-23 with the reason "used in tests" and a comment, read on screenshots (see [ci.md](ci.md)) | Set in the GitHub interface; checked read-only when asked | outside the code | In progress |
| T16 | An account with a secp256k1 key cannot be held in the vault | The key types of the vault's signing engine listed in its documentation are Ed25519, ECDSA on the NIST curves and RSA; secp256k1 is not listed. The test account `0.0.6101287` is an ECDSA account (Not tested end to end) | The accounts of that type keep their typed key; the ADR records the gap | 12g | Open |

## Decisions already taken for lot 12

- Order of work: this model and ADR 0027 first, with no code, then the supply chain, the hardening, the checks in the backend, the sign-in, the operator key and the keys of the accounts.
- Authentication with an identity provider (Keycloak), with two roles, `reader` and `writer`. `GET /` stays public.
- The operator key lives in a vault (HashiCorp Vault, Transit engine, Ed25519 key), persistent, in its own volume. The operator account is a new account whose key is created in the vault.
- No owner column before lot 12g.
- Upper bounds, rate limit and item 38 are lot 12c.

## Not decided

- Where the sign-in token is kept in the browser.
- Whether TLS is put in front of the stack.
- How the unseal material of the vault is kept and used at start.
- Whether Swagger stays served in every case (kept in part 12c, to be looked at in 12d).

## Not tested

- That a signature produced by the vault is accepted by the Hedera nodes (the SDK accepts an external signer, read in its source, not run).
- How many nodes a testnet transaction targets, and so how many signing requests the vault receives per transaction.
- That a paid query is signed through the same external signer as a transaction.
- That the library chosen to check the tokens loads in the backend, which is compiled to CommonJS.
- The capability the vault policy needs for the signing path.
- That OpenBao, the open source fork of the vault, behaves like it for Ed25519 signing; it was not considered further.
- That the ruleset `protect-main` refuses a push or a merge (the settings were read on 2026-12-21, the enforcement was not seen).
