# ADR 0027: Keycloak for authentication and Vault for the operator key

- Status: Accepted
- Date: 2026-12-18
- Note (2026-12-24): part 12c is written. It sets the upper bounds and a limit of requests per minute with `@nestjs/throttler` (both in [api.md](../api.md#limits)), and does not change the decision. The sentences of this ADR on the missing upper bounds describe the code of 2026-12-18. Swagger is still served on `/api`; this is to be looked at in part 12d.
- Note (2026-12-26): part 12d is written, with Keycloak 26.8.4 and `jose` 6.3.1. The library loads in the backend compiled to CommonJS with Node.js 22.12 or later, which closes one point of "Not proven". Parts 12d and 12e reach `main` together, through the branch `feature/authentication`, so that `main` never holds a backend that the frontend cannot sign in to. The order of the parts does not change. Swagger stays served on `/api`, with a button "Authorize". The trials by hand use the client `hedera-wallet-trial`, which gives a token for a name and a password.
- Note (2026-12-28): part 12e is written. The frontend signs in with the authorization code flow and PKCE, through `oidc-client-ts` 3.5.0 and a public client `hedera-wallet-frontend`. The token is kept in the memory of the page only, so a reload asks to sign in again. The address of the realm is a second `NEXT_PUBLIC_` variable, `NEXT_PUBLIC_AUTH_AUTHORITY`: it is public, not a secret. The frontend reads the roles of the token without checking its signature, only to hide the forms that a reader cannot use: the refusal is made by the backend.
- Note (2026-12-31): part 12f is written, with Vault 2.2.3 (file storage, HTTP, one unseal share, AppRole, a file audit device). The key `hedera-operator` is an Ed25519 key that is not exportable. The backend reads the public key from `HEDERA_PUBLIC_KEY`, logs in with `VAULT_ROLE_ID` and `VAULT_SECRET_ID` at the first signature, so it starts even when Vault is sealed, and answers 503 when Vault does not sign. Three points of "Not proven" are closed: on the testnet, the nodes accept the signatures of Vault (2026-12-30 and 2026-12-31); a paid query is signed by the same external signer (2026-12-30); and the policy needs `update` on the signing path (2026-12-30).

## Context

- No route of the backend has a guard and none reads an identity. `GET /` is used by the health check of Compose; every other route is open to any client that reaches the port (item 7 of [backend-evolutions.md](../backend-evolutions.md)).
- The operator pays every transaction and every paid query. Its private key is read from `HEDERA_PRIVATE_KEY` in `backend/.env` and held in the memory of the backend process (`backend/src/hedera/hedera-client.ts`, ADR 0017).
- The sender key of a transfer and the account key of an association are sent in request bodies (ADR 0009). ADR 0009 names signing by a wallet as an evolution that would need its own ADR.
- `CreateAccountDto.initialBalance` has no upper bound, so one anonymous request can fund a new account with nearly the whole operator balance. The other amounts and the length of a message have no upper bound either.
- The threats are listed in [threat-model.md](../threat-model.md), T1 to T16.
- The SDK in use, `@hashgraph/sdk` 2.81.0, has `Client.setOperatorWith(accountId, publicKey, transactionSigner)` and `Transaction.signWith(publicKey, transactionSigner)`, where the signer is a function that receives the bytes to sign and returns the signature. `setOperator` is a thin wrapper over `setOperatorWith`.
- The signing engine of Vault (Transit) lists the key types Ed25519, ECDSA on the NIST curves, RSA and symmetric keys. secp256k1 is not listed. The operator account is of type Ed25519; the test account `0.0.6101287` is ECDSA.

## Decision

1. **Identity.** Keycloak is the identity provider. The backend checks the access tokens itself, with the keys that Keycloak publishes, and checks the issuer, the audience, the expiry and the signing algorithm. Two roles exist: `reader` (every read) and `writer` (every route that creates or sends). Every route has a rule except `GET /`, which stays public. The identity of the caller is read from the validated token, never from the body.
2. **Operator key.** The operator key is created in HashiCorp Vault, in the Transit engine, as an Ed25519 key, and never leaves it. Vault has persistent storage in its own volume and is unsealed after each restart. The operator account is a new account created with the public key of that key and funded on the testnet; the current operator account and its key are abandoned. The shared client of ADR 0017 is built with `setOperatorWith` and a signer that asks Vault to sign, so `HEDERA_PRIVATE_KEY` is no longer read.
3. **Accounts of the users.** In the first steps the keys of the accounts stay typed, as in ADR 0009. In lot 12g the new accounts are created with a key made in Vault, the keys leave the request bodies for those accounts, and an owner (the identity of the user) is added once to the four kinds of record: accounts, tokens, topics and messages. Accounts of type ECDSA keep their typed key.
4. **Order.** Lot 12a is the threat model and this ADR, with no code. Then 12b the supply chain and the CI (items 40 and 41), 12c the hardening (item 38, upper bounds, rate limit), 12d the checks of the tokens in the backend, 12e the sign-in in the frontend, 12f the operator key in Vault and 12g the keys and the owners of the accounts. The new services come after 12b so that they are pinned and updated from the start.
5. **Left to the lots.** The versions of Keycloak and Vault, the library that checks the tokens, the sign-in flow of the frontend, the place of the token in the browser, the values of the upper bounds and the way Vault is unsealed are decided in the lot that needs them, with a dated note on this ADR if one of them changes what is written here.

## Alternatives considered

- **Authentication only, the operator key staying in `backend/.env`.** Rejected: it answers "who calls" and leaves the key that pays and signs in a file.
- **Keys of the new accounts in Vault from the first lot.** Not chosen first: it is the larger change, it needs the owner of each account and it changes the frontend model of ADR 0009. It is kept as lot 12g, and the choice of the operator key does not prevent it.
- **Signing by a wallet in the browser.** Not chosen: it changes the whole frontend model and removes the signing by the backend for the accounts. It stays possible later.
- **Importing the current operator key into Vault.** Rejected: the key has already lived in a file, and the import needs a wrapped key that the owner prepares by hand.
- **Changing the key of the current operator account.** Not chosen. The signing rules of that change were not checked.
- **Vault in development mode.** Rejected: it keeps nothing after a restart, while the SQLite volume keeps the accounts, so an operator account and its funds would become unusable.
- **OpenBao, the fork of Vault under the MPL 2.0 licence.** Not chosen: its support of Ed25519 signing was not checked. Vault is under the Business Source License 1.1 since 2023, which is not an open source licence in the sense of the OSI; this is accepted for a demonstration.
- **One role only (every signed-in user can do everything).** Rejected: a read costs the operator a paid query, so reading and writing are separated.
- **An owner column now.** Not chosen, to change the database once and not twice (ADR 0021).

## Consequences

- Two services are added to the Compose stack: Keycloak and Vault. Their memory and their start time in this project were not measured.
- Every Hedera transaction needs at least one signing request to Vault, one for each node it targets. The number of nodes was not measured.
- After a restart, Vault is sealed and no transaction can be signed until it is unsealed. An error of Vault is not mapped by the exception filter of ADR 0014, so it would be a 500 unless the lot maps it.
- The old operator account is left with its balance. The new one has to be funded.
- Until lot 12g the keys of the accounts stay in request bodies (T3), and the records have no owner (T14). After 12g the accounts of type ECDSA keep the exposure (T16).
- A user with the role `writer` can still spend the operator balance, within the upper bounds of lot 12c.
- The frontend has to sign in, and its CSP must allow Keycloak in `connect-src` (ADR 0020). Its tests that rely on the active account are touched.
- The e2e test lists the exact tables, so the owner of lot 12g changes it.
- Keycloak and Vault publish security fixes often, so lot 12b comes first.
- Item 7 is closed step by step and stays open until lot 12g.

## Part 12f: choices made for development

These choices suit a local demo on the testnet. Production would do otherwise.

| Here | In production |
|---|---|
| Vault on the same machine, over HTTP | A server of its own, over TLS, reached by the backend only |
| One server, file storage | Several servers with integrated storage, and backups |
| One unseal share | Several holders, or auto-unseal with a cloud KMS or an HSM |
| The root token is used for the setup and kept | Revoked after the setup; named administrator accounts |
| A `secret_id` without expiry, in `backend/.env` | A short life, delivered at deployment |
| One audit file on the server | Two audit devices, shipped elsewhere |
| The web interface of Vault is on | Off, or open to administrators only |
| The message of Vault goes to the client | A general message to the client, the detail in the logs |
| Vault signs the bytes it receives | A signing service that checks each transaction first |

Whoever holds `VAULT_ROLE_ID` and `VAULT_SECRET_ID` and can reach an unsealed Vault can have any transaction of the operator signed. The key itself stays in Vault with the current settings; an administrator of Vault can change them.

## Verification

No code was written and nothing was run for this decision.

### Proven

Read on 2026-12-18 in the repository.

- No `UseGuards` and no guard in the controllers of `backend/src`.
- `create-account.dto.ts` has `@IsNumber()` and `@Min(0)` on `initialBalance` and no maximum.
- `HEDERA_PRIVATE_KEY` and `setOperator` in `backend/src/hedera/hedera-client.ts`.
- `main.ts` serves Swagger on `/api` and listens on `0.0.0.0`; `compose.yaml` publishes the ports on `127.0.0.1`.
- Both Dockerfiles start from `node:22-bookworm-slim`; `ci.yml` selects its actions by tag.

Read in December 2026, not run.

- `Client.setOperatorWith` and `Transaction.signWith` in `@hashgraph/sdk` 2.81.0.
- The documentation of Vault: the key types of Transit, and a signing request that takes its input in base64.

### Not proven

- That a signature made by Vault is accepted by the Hedera nodes.
- How many nodes a testnet transaction targets.
- That a paid query is signed through the same external signer as a transaction.
- That the library chosen to check the tokens loads in the backend, which is compiled to CommonJS.
- The capability that the Vault policy needs on the signing path.
- That OpenBao signs with Ed25519 like Vault.
- The memory and the start time of Keycloak and Vault in this project.
- The settings of the GitHub repository.
