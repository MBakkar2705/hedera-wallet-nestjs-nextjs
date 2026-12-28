# CLAUDE.md

## Project

Hedera wallet. NestJS backend in `backend/` (source in `backend/src/`), Next.js frontend in `frontend/`. Both are members of one pnpm workspace: `pnpm-workspace.yaml` and `pnpm-lock.yaml` are at the repo root. The repo uses pnpm.

Current work: evolving the backend, one lot at a time, following `docs/backend-evolutions.md`. One lot = one branch = one pull request.

Claude writes the code in `backend/`, `frontend/` and `docs/`, after a detailed plan I approve and with diffs I review. I run the tests, review every change and commit. I must be able to explain every change before I commit it.

## Commands (backend)

- Install: `pnpm install`
- Test: `pnpm test` at the repo root runs the backend tests (12 suites, 108 tests; all must pass)

## Commands (frontend)

- Dev server (port 3001): `pnpm --filter frontend dev`
- Lint: `pnpm --filter frontend lint`
- Format check: `pnpm --filter frontend format:check` (`pnpm --filter frontend format` rewrites the files)
- Build: `pnpm --filter frontend build`
- Test: `pnpm --filter frontend test` (27 suites, 408 tests; all must pass). `pnpm --filter frontend test:cov` adds a coverage report.

## Rules

- Never read, create or print any `.env` file (including `.env.local`) or any private key.
- Never put a secret in frontend code. Anything prefixed `NEXT_PUBLIC_` is readable by any visitor: only the API base URL and the address of the Keycloak realm may go there, never `HEDERA_ACCOUNT_ID`, `HEDERA_PRIVATE_KEY` or any private key.
- Some backend endpoints take a private key in the request body (Hedera testnet demo only). In the frontend, keys stay in page memory only: never in `localStorage`, `sessionStorage`, cookies, URLs or logs.
- Before writing any file, give me a detailed plan: the files to change, what changes in each, why, and which tests are affected. Write only the files named in the plan I approved. After writing, show the diff and explain each choice.
- Do not modify `.github/`, the root `package.json` or `pnpm-workspace.yaml` unless I explicitly ask, naming the file. `pnpm-lock.yaml` changes only through `pnpm install` when a dependency is added, and Claude tells me.
- Backend: run `pnpm test` at the repo root after any change that touches the backend, and report the result. Frontend: after any change in `frontend/`, run `pnpm --filter frontend test`, `pnpm --filter frontend lint`, `pnpm --filter frontend format:check` and `pnpm --filter frontend build`, and report the result.
- When a change alters an API response shape, update the tests, Swagger, `docs/api.md` and the frontend in the same lot.
- Documentation: the code and the documents concerned (the README, `docs/` and the ADRs) go in one commit. Update the documentation only after my tests: a "Proven" list contains only what was observed. Create an ADR only for a real decision with alternatives. The body of an ADR is a record: only its status and notes change.
- Never say something works unless it was run and observed. Say what was not verified.
- Keep the API base URL in a single place in the frontend, and do not import code between `frontend/` and `backend/src/`, so the backend can later be split into services without changing the frontend.
- Do not run `git commit` or `git push`. I do the commits myself after reviewing. Read-only git is allowed.
- Stay on the current branch; do not create or delete branches. I create them.

## Documentation style

- Documents, code, commits and pull requests are in English. The chat is in French.
- Simple English: short sentences, concrete words, one idea per sentence. Say what a thing does, not how good it is. No filler or marketing words, no stock phrases.
- Project voice, impersonal: no "the author" or "the owner" for the person who runs the project, no "I" or "my". The one exception is a sentence about the supervision of the project, if the README has one.
- Say what is proven. Use "observed", "from the code" or "not tested". A point that is not proven is written as what was not done, the exact reason and how it would be handled in production, not as a weakness.
- A figure has a date and a source. The README announces, `docs/verification.md` proves.
- A living document does not tell how it was made: no "former README", no "moved from". Only the headers of archived records say where their text comes from.
- In a result line: no time of day, no "on screenshot". The date of the checks goes in the heading of the section.
- Each lot: one line in `docs/history.md`, one line in `docs/adr/README.md` if an ADR is added, and the README only if its figures or its limits change. Also, in the same commit as the code: `docs/api.md` when a route or a response changes, `docs/data-model.md` when a table changes, `docs/next-steps.md` when an item opens or closes, and the figures of `docs/testing.md` and `docs/ci.md` when the tests or the CI change (run the checks again and write the new date). The checks of the lot go in a new section of `docs/verification.md`: what was checked, where and how, and the result with its status. A point that stays untested goes in its list "Not tested".

These rules apply to new text. Older text keeps its wording.
