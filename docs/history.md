# History of the project

The repository started in July 2025 as the backend of a coding challenge. From October 2026 it evolves by lots: one branch, one pull request and one merge for each lot. What was tried in a lot, and what was observed, is recorded in the notes of the ADR concerned and in the items of [backend-evolutions.md](backend-evolutions.md). The ADR are indexed in [adr/README.md](adr/README.md). The dates are those of the commits and of the merge commits.

## 1. The backend (July to September 2025)

The backend answers the backend path of the Deep Tech Academy Hedera Challenge: a minimalist Hedera wallet with NestJS, SQLite, Swagger and Jest. These 8 commits were made without a pull request. The steps, the notes on the unit tests and the notes on Swagger, as the README described them, are kept in [archive/backend-steps.md](archive/backend-steps.md) and [archive/unit-tests-and-swagger.md](archive/unit-tests-and-swagger.md). The ADR [0001](adr/0001-nestjs-as-backend-framework.md), [0002](adr/0002-sqlite-and-typeorm-for-persistence.md), [0003](adr/0003-jest-for-backend-tests.md) (NestJS, SQLite with TypeORM, Jest) were written afterwards and added to the repository on 2026-10-09.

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
| [#2](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/2) | 2026-10-09 | The Next.js frontend in the pnpm workspace, the CORS of the backend for the frontend, `.env.example`, and the ADR template with the ADR 0001 to 0012. | ADR [0004](adr/0004-ai-assistant-rules.md), [0005](adr/0005-docker-image-for-the-backend.md), [0006](adr/0006-github-actions-continuous-integration.md), [0007](adr/0007-environment-variables.md), [0008](adr/0008-frontend-integration-in-the-repository.md), [0009](adr/0009-private-keys-in-the-frontend.md), [0010](adr/0010-active-account-in-memory.md), [0011](adr/0011-design-system-tailwind-local-components.md), [0012](adr/0012-backend-and-frontend-in-sibling-folders.md) |

## 3. The evolutions of the backend (October 2026)

The items of [backend-evolutions.md](backend-evolutions.md) are made in lots, one pull request each. The ADR column gives the ADR written in the lot, then the ADR that received a note.

| Lot | Pull request | Merged | What was done | More |
|---|---|---|---|---|
| 1. Rules and tooling | [#3](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/3) | 2026-10-11 | Rules for the assistant, backend lint and Prettier format check, a runnable end-to-end test, `docker run --init`, more steps in the CI. | Items 11, 12, 15; ADR [0013](adr/0013-backend-lint-format-and-e2e-checks.md); notes in [0004](adr/0004-ai-assistant-rules.md), [0005](adr/0005-docker-image-for-the-backend.md), [0006](adr/0006-github-actions-continuous-integration.md) |
| 2. Error handling | [#4](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/4) | 2026-10-12 | Hedera errors become 404 and 400 through a global filter, an empty topic answers 200, the request bodies are validated. | Items 1, 2, 13, 20; ADR [0014](adr/0014-global-filter-for-hedera-errors.md) |
| 3. Token responses | [#5](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/5) | 2026-10-13 | Structured balances and token details in the account lookup, value and unit on transfers, a paginated list of the tokens created by the backend. | Items 3, 4, 5; ADR [0015](adr/0015-structured-amounts-and-token-balances.md), [0016](adr/0016-paginated-list-of-the-tokens.md) |
| 4. Configuration | [#6](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/6) | 2026-10-13 | CORS origin, port and database path read from environment variables, one operator account and one shared Hedera client, an end-to-end test isolated from the local database. | Items 9, 10, 24; ADR [0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md); notes in [0007](adr/0007-environment-variables.md) |
| 5. Strict TypeScript | [#7](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/7) | 2026-10-14 | `strict: true` in the backend, with `!` on the 75 properties that a library fills, and the backend build in the CI. | Items 16, 25; ADR [0018](adr/0018-typescript-strict-mode-in-the-backend.md); notes in [0006](adr/0006-github-actions-continuous-integration.md) |
| 6. Frontend CSP | [#8](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/8) | 2026-10-15 | The account and its key are checked when the account is activated, and every page carries a Content Security Policy with a nonce for each request. | Item 19; ADR [0019](adr/0019-check-of-the-account-and-its-key-at-activation.md), [0020](adr/0020-content-security-policy-with-a-nonce.md); notes in [0010](adr/0010-active-account-in-memory.md) |
| 7. Hygiene and security | [#9](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/9) | 2026-10-15 | Explicit table names and a new database, the private key of a created account returned once and no longer stored, a key of 64 hexadecimal characters read with the type of the account, dead code removed, a `ValidationPipe` that refuses unknown properties, a Prettier check for the frontend. | Items 17, 18, 26, 27, 28, 29; ADR [0021](adr/0021-explicit-table-names-and-a-new-database.md), [0022](adr/0022-private-key-returned-once-and-not-stored.md), [0023](adr/0023-private-key-read-with-the-type-of-the-account.md); notes in [0002](adr/0002-sqlite-and-typeorm-for-persistence.md), [0006](adr/0006-github-actions-continuous-integration.md), [0009](adr/0009-private-keys-in-the-frontend.md), [0014](adr/0014-global-filter-for-hedera-errors.md), [0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md), [0019](adr/0019-check-of-the-account-and-its-key-at-activation.md) |

## 4. Verification and security updates (November 2026)

Lot 8 tried what the items and the ADR listed as not tested or not proven, and recorded what each check showed. It was made in two pull requests. Lot 8b, between them, updated the dependencies after an audit.

| Lot | Pull request | Merged | What was done | More |
|---|---|---|---|---|
| 8. Verification, first part | [#10](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/10) | 2026-11-17 | `POST /accounts` documented as 201, a private key that cannot be read answers 400 instead of 500, fragments of private keys removed from the README examples. | Items 21, 22, 30; notes in [0015](adr/0015-structured-amounts-and-token-balances.md), [0023](adr/0023-private-key-read-with-the-type-of-the-account.md) |
| 8b. Security updates | [#11](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/11) | 2026-11-17 | Next.js 16.4.6, the backend dependencies updated inside their ranges, an override of `protobufjs`, a CI status badge in the README. | Item 31; notes in [0005](adr/0005-docker-image-for-the-backend.md), [0006](adr/0006-github-actions-continuous-integration.md), [0008](adr/0008-frontend-integration-in-the-repository.md), [0019](adr/0019-check-of-the-account-and-its-key-at-activation.md), [0020](adr/0020-content-security-policy-with-a-nonce.md) |
| 8. Verification, second part | [#12](https://github.com/MBakkar2705/hedera-wallet-nestjs-nextjs/pull/12) | 2026-11-19 | The decimals of the tokens read from the mirror node and shown by the frontend, a README contract fix, a dead line removed, and the checks of the lot recorded in the items and in the notes of the ADR. | Items 3, 32 done and 33 to 38 opened; ADR [0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md); notes in [0003](adr/0003-jest-for-backend-tests.md), [0004](adr/0004-ai-assistant-rules.md), [0005](adr/0005-docker-image-for-the-backend.md), [0006](adr/0006-github-actions-continuous-integration.md), [0010](adr/0010-active-account-in-memory.md), [0011](adr/0011-design-system-tailwind-local-components.md), [0012](adr/0012-backend-and-frontend-in-sibling-folders.md), [0013](adr/0013-backend-lint-format-and-e2e-checks.md), [0014](adr/0014-global-filter-for-hedera-errors.md), [0015](adr/0015-structured-amounts-and-token-balances.md), [0016](adr/0016-paginated-list-of-the-tokens.md), [0017](adr/0017-one-operator-account-and-one-shared-hedera-client.md), [0018](adr/0018-typescript-strict-mode-in-the-backend.md), [0019](adr/0019-check-of-the-account-and-its-key-at-activation.md), [0020](adr/0020-content-security-policy-with-a-nonce.md), [0022](adr/0022-private-key-returned-once-and-not-stored.md), [0023](adr/0023-private-key-read-with-the-type-of-the-account.md) |

## 5. Documentation and next lots

| Lot | Status | What it contains |
|---|---|---|
| 9. Documentation | In progress, branch `feature/documentation`, no pull request yet | The README cut down to a short front page, one document per subject, this history and an index of the ADR. |
| 10. Microservices | Not started, branch `feature/microservices` (indicative) | The last lot of the plan, after the backend evolutions. |

The plan in [backend-evolutions.md](backend-evolutions.md) numbers the microservices lot 9. It is lot 10 since the documentation lot.
