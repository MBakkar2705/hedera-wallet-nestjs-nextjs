# Next steps

What is left to do. Each open item is described in [backend-evolutions.md](backend-evolutions.md), with how it is known (observed or from the code). This page only groups them. The lots that were made are in [history.md](history.md).

## Next lots

The plan of the lots is in [backend-evolutions.md](backend-evolutions.md#plan-of-the-lots). Lot 11, Docker Compose, is made ([history.md](history.md#6-docker-compose-december-2026)). Lot 12 is started (its parts 12a and 12b are written); lot 13 is not, and the branch names are indicative.

- **Lot 12: security and authentication** (`feature/security`), in seven parts: 12a the threat model and ADR 0027 ([threat-model.md](threat-model.md), [ADR 0027](adr/0027-keycloak-and-vault-for-authentication-and-signing.md)), done; 12b the supply chain and the CI (items 40 and 41), done; 12c the hardening (item 38, upper bounds, a rate limit); 12d the checks of the tokens in the backend and the level 2 of the check of the stack in the CI (an API call that reads the database); 12e the sign-in in the frontend; 12f the operator key in Vault; 12g the keys of the accounts and the owner of each record (item 7).
- **Correction of the dependency alerts**: a separate step after part 12b, not named or numbered yet. 58 Dependabot alerts were open on 2026-12-21, 42 of them from `sqlite3` and `@hashgraph/sdk` (see [ci.md](ci.md#dependency-alerts-on-2026-12-21)).
- **Lot 13: microservices** (`feature/microservices`). The last lot of the plan: the split of the backend into services.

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
| 7 | There is no authentication. Anyone who reaches the API can create tokens paid by the operator account, and private keys travel in request bodies. | Lot 12, parts 12d to 12g |
| 38 | The backend answers with the header `X-Powered-By: Express`. | Lot 12, part 12c |

### Frontend

| Item | In short | Plan |
|---|---|---|
| 36 | In dark mode, 4 elements of `/topics` fail the contrast audit of Lighthouse (2026-11-19). Light mode passes. | Open |
| 37 | The form fields have no `id` or `name`, and the browser reports a notice on each page. | Open |
| 39 | After a successful transfer, a new submission that fails its checks leaves the previous result on the page of `/transfer`. | Open |

### Tests

| Item | In short | Plan |
|---|---|---|
| 34 | The private keys of the threshold test account were not kept. The association and the token transfer for a threshold account stay untested. | Open |
