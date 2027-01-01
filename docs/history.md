# History of the project

The repository started in July 2025 as the backend of a coding challenge. From October 2026 it evolves by lots: one branch, one pull request and one merge for each lot. What was tried in a lot, and what was observed, is recorded in the notes of the ADRs concerned and in the items of [backend-evolutions.md](backend-evolutions.md). The ADRs are indexed in [adr/README.md](adr/README.md). The dates are those of the commits and of the merge commits.

## 1. The backend (July to September 2025)

The backend answers the backend path of the Deep Tech Academy Hedera Challenge: a minimalist Hedera wallet with NestJS, SQLite, Swagger and Jest. These 8 commits were made without a pull request.

The steps, the notes on the unit tests and the notes on Swagger are kept in [archive/backend-steps.md](archive/backend-steps.md) and [archive/unit-tests-and-swagger.md](archive/unit-tests-and-swagger.md). The other sections of the README of that time (description, stack, structure, setup, Docker and CI, notes) are kept in [archive/readme-sections.md](archive/readme-sections.md).

ADRs [0001](adr/0001-nestjs-as-backend-framework.md), [0002](adr/0002-sqlite-and-typeorm-for-persistence.md) and [0003](adr/0003-jest-for-backend-tests.md) (NestJS, SQLite with TypeORM, Jest) were written afterwards and added to the repository on 2026-10-09.

| Date | What was done | More |
|---|---|---|
| 2025-07-22 | Initial commit of the backend, then a fix of the README. | |
| 2025-07-23 | Unit tests: coverage of `TokensService` and `TopicsService`, and `AppController` delegating to `AppService` (3 commits). | |
| 2025-09-15 | The route `GET /topics/:topicId/messages`, with its unit tests and its Swagger documentation. Before it, the messages of a topic were read in SQLite by hand (3 commits). | |

## 2. Docker, CI and the frontend (October 2026)

From 2026-10-07 the repository is taken up again to practise frontend development on an existing wallet.

| Pull request | Merged | What was done | More |
|---|---|---|---|
| [#1](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/1) | 2026-10-07 | `CLAUDE.md` with the rules for the assistant, a multi-stage `Dockerfile`, `.dockerignore`, the GitHub Actions CI, and the README that documents them. | |
| [#2](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/2) | 2026-10-09 | The Next.js frontend in the pnpm workspace, the CORS of the backend for the frontend, `.env.example`, and the ADR template and ADRs 0001 to 0012. | ADRs 0004 to 0012, see the [index](adr/README.md) |

## 3. The evolutions of the backend (October 2026)

The items of [backend-evolutions.md](backend-evolutions.md) are made in lots, one pull request each. The column "More" gives the items of the lot, the ADRs written in it, then the ADRs that received a note.

| Lot | Pull request | Merged | What was done | More |
|---|---|---|---|---|
| 1. Rules and tooling | [#3](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/3) | 2026-10-11 | Rules for the assistant, backend lint and Prettier format check, a runnable end-to-end test, `docker run --init`, more steps in the CI. | Items 11, 12, 15; ADR [0013](adr/0013-backend-lint-format-and-e2e-checks.md); notes in [0004](adr/0004-ai-assistant-rules.md), [0005](adr/0005-docker-image-for-the-backend.md), [0006](adr/0006-github-actions-continuous-integration.md) |
| 2. Error handling | [#4](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/4) | 2026-10-12 | Hedera errors become 404 and 400 through a global filter, an empty topic answers 200, the request bodies are validated. | Items 1, 2, 13, 20; ADR [0014](adr/0014-global-filter-for-hedera-errors.md) |
| 3. Token responses | [#5](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/5) | 2026-10-13 | Structured balances and token details in the account lookup, value and unit on transfers, a paginated list of the tokens created by the backend. | Items 3, 4, 5; ADRs [0015](adr/0015-structured-amounts-and-token-balances.md), [0016](adr/0016-paginated-list-of-the-tokens.md) |
| 4. Configuration | [#6](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/6) | 2026-10-13 | CORS origin, port and database path read from environment variables, one operator account and one shared Hedera client, an end-to-end test isolated from the local database. | Items 9, 10, 24; ADR [0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md); notes in [0007](adr/0007-environment-variables.md) |
| 5. Strict TypeScript | [#7](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/7) | 2026-10-14 | `strict: true` in the backend, with `!` on the 75 properties that a library fills, and the backend build in the CI. | Items 16, 25; ADR [0018](adr/0018-typescript-strict-mode-in-the-backend.md); notes in [0006](adr/0006-github-actions-continuous-integration.md) |
| 6. Frontend CSP | [#8](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/8) | 2026-10-15 | The account and its key are checked when the account is activated, and every page carries a Content Security Policy with a nonce for each request. | Item 19; ADRs [0019](adr/0019-check-of-the-account-and-its-key-at-activation.md), [0020](adr/0020-content-security-policy-with-a-nonce.md); notes in [0010](adr/0010-active-account-in-memory.md) |
| 7. Hygiene and security | [#9](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/9) | 2026-10-15 | Explicit table names and a new database, the private key of a created account returned once and no longer stored, a key of 64 hexadecimal characters read with the type of the account, dead code removed, a `ValidationPipe` that refuses unknown properties, a Prettier check for the frontend. | Items 17, 18, 26, 27, 28, 29; ADRs [0021](adr/0021-explicit-table-names-and-a-new-database.md), [0022](adr/0022-private-key-returned-once-and-not-stored.md), [0023](adr/0023-private-key-read-with-the-type-of-the-account.md); notes in ADRs 0002, 0006, 0009, 0014, 0017 and 0019 |

## 4. Verification and security updates (November 2026)

Lot 8 tried what the items and the ADRs listed as not tested or not proven, and recorded what each check showed. It was made in two pull requests. Lot 8b, between them, updated the dependencies after an audit.

| Lot | Pull request | Merged | What was done | More |
|---|---|---|---|---|
| 8. Verification, first part | [#10](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/10) | 2026-11-17 | `POST /accounts` documented as 201, a private key that cannot be read answers 400 instead of 500, fragments of private keys removed from the README examples. | Items 21, 22, 30; notes in [0015](adr/0015-structured-amounts-and-token-balances.md), [0023](adr/0023-private-key-read-with-the-type-of-the-account.md) |
| 8b. Security updates | [#11](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/11) | 2026-11-17 | Next.js 16.4.6, the backend dependencies updated inside their ranges, an override of `protobufjs`, a CI status badge in the README. | Item 31; notes in ADRs 0005, 0006, 0008, 0019 and 0020 |
| 8. Verification, second part | [#12](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/12) | 2026-11-19 | The decimals of the tokens read from the mirror node and shown by the frontend, two fixes in the README (the minimum amount of a token transfer and a code sample), a commented line removed from the code, and the checks of the lot recorded in the items and in the notes of the ADRs. | Items 3, 32 done and 33 to 38 opened; ADR [0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md); notes in 17 ADRs (0003 to 0006, 0010 to 0020, 0022 and 0023) |

## 5. Documentation and next lots

| Lot | Status | What it contains |
|---|---|---|
| 9. Documentation | Merged on 2026-12-14, [#13](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/13) | The README cut down to a short front page, one document per subject (getting started, API, data model, tests, CI, verification, next steps), this history, an index of the ADRs, a licence and a security policy. The earlier sections of the README are kept in `docs/archive/`. |
| 10. Frontend tests | Merged on 2026-12-15, [#15](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/15) | Jest and React Testing Library in the frontend ([ADR 0025](adr/0025-jest-and-react-testing-library-for-the-frontend-tests.md)): 346 tests in 20 suites for the network layer, the check of a private key, the active account and its timer, the shared components, the four pages, the Content Security Policy of the proxy, and the private key kept out of the storage, the URL and the console. Item 35 done (the previous card is cleared before the account ID is checked), the step "Frontend tests" in the CI, and the folder `coverage` ignored by the lint. |
| 11. Docker Compose | Merged on 2026-12-17, [#17](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/17), see [section 6](#6-docker-compose-december-2026) | A quick start that starts the backend and the frontend together. |
| 12. Security and authentication | Started, in seven parts. Part 12a merged on 2026-12-18, [#19](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/19). Part 12b merged on 2026-12-22, [#20](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/20). Part 12b+ (the correction of the dependency alerts) merged on 2026-12-23, [#29](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/29). Part 12c (the hardening) merged on 2026-12-24, [#30](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/30). Part 12d (the checks of the tokens) merged into `feature/authentication` on 2026-12-26, [#31](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/31). Part 12e (the sign-in in the frontend) merged into `feature/authentication` on 2026-12-28, [#35](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/35). The check of the quick start, [#36](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/36), and the lock after wrong passwords, [#37](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/37), merged on 2026-12-29; parts 12d and 12e reached `main` with them on the same day, [#38](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/38). Part 12f (the operator key in Vault): pull request [#43](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/43), opened on 2027-01-01 | Part 12a: the threat model ([threat-model.md](threat-model.md)) and [ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md), and the parts of the lot recorded in the items and in the plan of the lots. Part 12b: the base images and the actions pinned, Dependabot, a job `stack` in the CI that starts the stack, items 40 and 41 done, and the repository settings and the ruleset `protect-main` recorded on 2026-12-21. Part 12b+: six pull requests of Dependabot merged (#23 to #28), the four CodeQL alerts dismissed, the 58 alerts of 2026-12-21 brought to 30 advisories on the lockfile of the branch (`pnpm audit`), sqlite3 moved to 6.0.1, both images moved to Debian 13, and a register of the remaining risks ([known-vulnerabilities.md](known-vulnerabilities.md)). Part 12c: the header `X-Powered-By` removed, a maximum on the amounts and on the sizes of the texts, a limit of requests per minute with `@nestjs/throttler`, and item 38 done. Part 12d: Keycloak 26.8.4 in the Compose stack with a realm, two roles and two demo accounts, the check of the access tokens with `jose`, a rule on every route (only `GET /` is public), Swagger with "Authorize" and the refusals announced, a CI check of a protected route, Dependabot on the image of Keycloak, and item 12 reopened. Part 12e: the sign-in of the web interface with Keycloak (`oidc-client-ts`, authorization code with PKCE, token in memory), the forms that create or send hidden from a reader, and the messages of the sign-in. Part 12f: Vault in the Compose stack with a Transit key, an access of the backend limited to signing, the transactions of the operator signed through Vault, a 503 when Vault does not sign, and the tokens of the operator sent without a private key. Still planned: item 7. |
| 13. Microservices | Not started, branch `feature/microservices` (indicative) | The last lot of the plan: the split of the backend into services. |

The lots 9 to 13 have the same numbers in the plan of [backend-evolutions.md](backend-evolutions.md#plan-of-the-lots).

## 6. Docker Compose (December 2026)

Lot 11 adds one command that starts the backend and the frontend together.

| Lot | Pull request | Merged | What was done | More |
|---|---|---|---|---|
| 11. Docker Compose | [#17](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/17) | 2026-12-17 | `compose.yaml` with two services, a `Dockerfile` for the frontend, a named volume for the database, the two ports published on `127.0.0.1`, a health check of the backend, and a second job `docker` in the CI that builds the two images. | Items 40 and 41 opened; ADR [0026](adr/0026-docker-compose.md); note in [0005](adr/0005-docker-image-for-the-backend.md) |
