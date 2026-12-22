# Index of the ADRs

An ADR (Architecture Decision Record) is the written record of a design decision: what was chosen, why, which alternatives were rejected and what the choice costs. In this project one is written only for a real decision with alternatives.

Each file follows [0000-template.md](0000-template.md): the status and the date, then the context, the decision, the alternatives considered, the consequences and a verification that separates what was proven from what was not. The body of an ADR is a record: only its status and its dated notes change. The notes are at the top of the file, under the date, and say what changed afterwards.

The 27 ADRs are accepted and none has been superseded. Seven carry an amendment in their status line: 0004, 0005, 0006, 0007, 0008, 0014 and 0026.

The table follows the order of the numbers. The column "In the history" leads to the matching part of [history.md](../history.md).

| ADR | Decision | In the history | Accepted on |
|---|---|---|---|
| [0001](0001-nestjs-as-backend-framework.md) | NestJS as the backend framework | [phase 1](../history.md#1-the-backend-july-to-september-2025) | 2026-10-09 |
| [0002](0002-sqlite-and-typeorm-for-persistence.md) | SQLite and TypeORM for persistence | [phase 1](../history.md#1-the-backend-july-to-september-2025) | 2026-10-09 |
| [0003](0003-jest-for-backend-tests.md) | Jest for the backend tests | [phase 1](../history.md#1-the-backend-july-to-september-2025) | 2026-10-09 |
| [0004](0004-ai-assistant-rules.md) | Rules for the AI coding assistant | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-08 |
| [0005](0005-docker-image-for-the-backend.md) | A multi-stage Docker image for the backend | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-09 |
| [0006](0006-github-actions-continuous-integration.md) | Continuous integration with GitHub Actions | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-09 |
| [0007](0007-environment-variables.md) | Environment variables | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-08 |
| [0008](0008-frontend-integration-in-the-repository.md) | Frontend integration in the repository | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-08 |
| [0009](0009-private-keys-in-the-frontend.md) | Private keys in the frontend | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-08 |
| [0010](0010-active-account-in-memory.md) | Active account held in memory | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-08 |
| [0011](0011-design-system-tailwind-local-components.md) | Design system with Tailwind tokens and local components | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-09 |
| [0012](0012-backend-and-frontend-in-sibling-folders.md) | Backend and frontend in sibling folders | [PR #2](../history.md#2-docker-ci-and-the-frontend-october-2026) | 2026-10-09 |
| [0013](0013-backend-lint-format-and-e2e-checks.md) | Backend lint, format and end-to-end checks | [lot 1](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-11 |
| [0014](0014-global-filter-for-hedera-errors.md) | A global filter that turns Hedera errors into HTTP responses | [lot 2](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-11 |
| [0015](0015-structured-amounts-and-token-balances.md) | Structured amounts and token balances next to the formatted fields | [lot 3](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-13 |
| [0016](0016-paginated-list-of-the-tokens.md) | A paginated list of the tokens created by the backend | [lot 3](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-13 |
| [0017](0017-one-operator-account-and-one-shared-hedera-client.md) | One operator account in the environment and one shared Hedera client | [lot 4](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-13 |
| [0018](0018-typescript-strict-mode-in-the-backend.md) | TypeScript strict mode in the backend, with `!` on the properties filled by a library | [lot 5](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-14 |
| [0019](0019-check-of-the-account-and-its-key-at-activation.md) | Check of the account and of its key when an account is activated | [lot 6](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-14 |
| [0020](0020-content-security-policy-with-a-nonce.md) | Content Security Policy with a nonce for each request | [lot 6](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-15 |
| [0021](0021-explicit-table-names-and-a-new-database.md) | Explicit names for the tables, and a new database instead of a migration | [lot 7](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-15 |
| [0022](0022-private-key-returned-once-and-not-stored.md) | The private key of a created account is returned once and not stored | [lot 7](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-15 |
| [0023](0023-private-key-read-with-the-type-of-the-account.md) | A private key of 64 hexadecimal characters is read with the type of the account | [lot 7](../history.md#3-the-evolutions-of-the-backend-october-2026) | 2026-10-15 |
| [0024](0024-decimals-of-the-tokens-from-the-mirror-node.md) | The decimals of the tokens come from the mirror node | [lot 8](../history.md#4-verification-and-security-updates-november-2026) | 2026-11-18 |
| [0025](0025-jest-and-react-testing-library-for-the-frontend-tests.md) | Jest and React Testing Library for the frontend tests | [lot 10](../history.md#5-documentation-and-next-lots) | 2026-12-15 |
| [0026](0026-docker-compose.md) | Docker Compose to run the backend and the frontend | [lot 11](../history.md#6-docker-compose-december-2026) | 2026-12-17 |
| [0027](0027-keycloak-and-vault-for-authentication-and-signing.md) | Keycloak for authentication and Vault for the operator key | [lot 12](../history.md#5-documentation-and-next-lots) | 2026-12-18 |

The records are numbered in the order of the project: first the backend, then the frontend and what goes with it. They were renumbered to follow this order. Earlier commit messages use the former numbers: former 0001 is now 0009, 0002 is 0008, 0003 is 0007, 0005 is 0010, 0006 is 0011 and 0007 is 0012. The former 0008 to 0012 were never committed under those numbers. ADR 0004 keeps its number.
