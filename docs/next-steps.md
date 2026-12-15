# Next steps

What is left to do. Each open item is described in [backend-evolutions.md](backend-evolutions.md), with how it is known (observed or from the code). This page only groups them. The lots that were made are in [history.md](history.md).

## Next lots

The plan of the lots is in [backend-evolutions.md](backend-evolutions.md#plan-of-the-lots). None of the three lots below is started, and their branch names are indicative.

- **Lot 11: security and authentication** (`feature/security`). Items 7 and 38.
- **Lot 12: Docker Compose** (`feature/docker-compose`). A quick start that starts the backend and the frontend together. Today the repository has a Dockerfile for the backend only ([getting-started.md](getting-started.md#run-the-backend-in-a-container)). It has no compose file and no Dockerfile for the frontend.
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
| 7 | There is no authentication. Anyone who reaches the API can create tokens paid by the operator account, and private keys travel in request bodies. | Lot 11 |
| 38 | The backend answers with the header `X-Powered-By: Express`. | Lot 11 |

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
