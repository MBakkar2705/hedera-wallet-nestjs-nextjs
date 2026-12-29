# Next steps

What is left to do. Each open item is described in [backend-evolutions.md](backend-evolutions.md), with how it is known (observed or from the code). This page only groups them. The lots that were made are in [history.md](history.md).

## Next lots

The plan of the lots is in [backend-evolutions.md](backend-evolutions.md#plan-of-the-lots). Lot 11, Docker Compose, is made ([history.md](history.md#6-docker-compose-december-2026)). Lot 12 is started (its parts 12a to 12e, 12b+ included, are merged, 12d and 12e into `feature/authentication`); lot 13 is not, and the branch names are indicative.

- **Lot 12: security and authentication** (`feature/security`), in seven parts: 12a the threat model and ADR 0027 ([threat-model.md](threat-model.md), [ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md)), done; 12b the supply chain and the CI (items 40 and 41), done; 12c the hardening (item 38, upper bounds, a rate limit), done; 12d the checks of the tokens in the backend and the level 2 of the check of the stack in the CI (an API call that reads the database), done; 12e the sign-in in the frontend, done; 12f the operator key in Vault; 12g the keys of the accounts and the owner of each record (item 7).
- **12d and 12e together**: both are merged into `feature/authentication` (on 2026-12-26 and 2026-12-28), and that branch is merged into `main` next. Until then `main` keeps the backend without sign-in.
- **Dependency alerts**: part 12b+ corrected the dependency alerts (`fix/dependency-alerts`, merged on 2026-12-23). The ones that remain are accepted one by one in [known-vulnerabilities.md](known-vulnerabilities.md). On GitHub, 30 were open on 2026-12-24.
- **Node.js 26**: the two pull requests of Dependabot that propose it (#21 and #22) are open. They fail because of `RUN corepack enable` (see [ci.md](ci.md)). Not decided.
- **Lot 13: microservices** (`feature/microservices`). The last lot of the plan: the split of the backend into services.

## Later evolutions

- **Sign-in with MetaMask.** Link a MetaMask wallet to an account of Keycloak, after the sign-in. Not planned and not designed. Whether transactions are signed by a wallet (the evolution named in [ADR 0009](adr/0009-private-keys-in-the-frontend.md)) has to be decided before part 12g.

## Open items

Eleven items are open. The number is the number of the item in `backend-evolutions.md`. "Not planned" means that the plan leaves the item out for now: it needs a product decision, a heavier change, or a closer look first.

### API

| Item | In short | Plan |
|---|---|---|
| 6 | The treasury of a new token is always the operator account. | Not planned |
| 8 | A HBAR transfer needs at least 1 HBAR, token amounts are integers, and tokens are created with 0 decimals. | Not planned |
| 14 | The messages of a topic come from the local database only. A message published by another means does not appear. | Not planned |
| 23 | `page=abc` gives two validation messages and one of them is misleading. Every wrong value is refused, so it was not corrected. | Not planned |
| 33 | A token transfer takes the smallest unit of the token: 1.50 of a token with 2 decimals is sent as `150`. The form shows a help line. | Open |

### Security

| Item | In short | Plan |
|---|---|---|
| 7 | The backend asks for a token and a role since 12d and the frontend signs in since 12e, but private keys travel in request bodies and the records have no owner. | Lot 12, parts 12f and 12g |

### Frontend

| Item | In short | Plan |
|---|---|---|
| 36 | In dark mode, 4 elements of `/topics` fail the contrast audit of Lighthouse (2026-11-19). Light mode passes. | Open |
| 37 | The form fields have no `id` or `name`, and the browser reports a notice on each page. | Open |
| 39 | After a successful transfer, a new submission that fails its checks leaves the previous result on the page of `/transfer`. | Open |

### Tests

| Item | In short | Plan |
|---|---|---|
| 12 | Jest warns that a worker process did not exit gracefully. Seen again on 2026-12-25; the cause is not known. | Open |
| 34 | The private keys of the threshold test account were not kept. The association and the token transfer for a threshold account stay untested. | Open |
