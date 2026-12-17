# Verification

This document records what was checked, where, how and with what result. The README announces, this page proves. The checks of the earlier lots are in the items of [backend-evolutions.md](backend-evolutions.md) and in the notes of the [ADRs](adr/README.md).

## Legend

- **Observed**: run or seen, on the date given. A script run on the repository counts as observed.
- **From the code**: read in the code or in a file, and not run.
- **Not tested**: neither run nor seen.

A figure has a date and a source. Each check has an id: the number of the lot, a dot and a number.

## Lot 9. Documentation

The checks were made on 2026-12-14, on Windows 11 with PowerShell, unless another date is given.

### The behaviour and the figures

| Id | What | Where and how | Result |
|---|---|---|---|
| 9.1 | The checks of the repository | The commands of [testing.md](testing.md), with Node v22.23.4 and pnpm 10.11.0 | Observed. All ended with exit code 0: 84 unit tests in 10 suites, 10 end-to-end tests, lint, format check and build of the backend and the frontend. `git status --short` was empty afterwards. |
| 9.2 | The 11 routes and their errors | `curl.exe` on the running backend, on the testnet, with the body sent through stdin | Observed. The responses and the errors written in [api.md](api.md). |
| 9.3 | The quoting of `curl.exe` | A JSON body after `-d` with `\"`, then the same body through stdin with `--data-binary "@-"` | Observed. The first form reached the backend as invalid JSON (`Expected property name or '}' at position 1`). The second was accepted. |
| 9.4 | The types of the columns | `node -e` with `sqlite3`, reading `sqlite_master` in `backend/hedera-wallet.db` | Observed. 6 tables, with the types of [data-model.md](data-model.md). |
| 9.5 | Which route writes which table | `backend/src/` | From the code. The column "Table written" of [api.md](api.md). |
| 9.6 | The last run of the CI on `main` before this lot | The page of run #77 on GitHub | Observed. Success in 53 s, 49 s for the job `test`, commit `eefbd54`, one warning about Node.js 20. The run is of 2026-11-19. |
| 9.7 | The steps of the CI | `.github/workflows/ci.yml` | From the code. The triggers, the permissions, the concurrency and the steps of [ci.md](ci.md). |
| 9.8 | The dark theme | Four screenshots of `/accounts`, `/transfer`, `/tokens` and `/topics`, in a browser | Observed. The dark colours display on the four pages. |
| 9.9 | The code did not change in this lot | `git diff --name-only eefbd54..HEAD` on `backend`, `frontend`, `.github`, `package.json`, `pnpm-lock.yaml` and `pnpm-workspace.yaml` | Observed. No file is listed. Only documents, `LICENSE` and `SECURITY.md` were added or changed. |
| 9.10 | Private vulnerability reporting | The settings of the repository (Advanced Security) and the overview of the tab "Security and quality", on screenshots | Observed. The repository is public. The feature is enabled (the button next to it is Disable). The overview shows "Security policy: Disabled": `SECURITY.md` was not in the repository yet. |

### The documents

| Id | What | Where and how | Result |
|---|---|---|---|
| 9.11 | The page `/accounts` in the README | Two screenshots of the page, in a browser, joined into one image | Observed. The part that the two screenshots share is identical (largest difference between two pixels: 0). The image shows in the Markdown preview of VS Code. |
| 9.12 | The diagrams | The Markdown preview of VS Code | Observed. The diagram of [data-model.md](data-model.md) and the one of the README show. A label with `@` in the diagram of the README was refused (`Parse error on line 4`, `got 'LINK_ID'`), so the label is `Hedera SDK`. |
| 9.13 | The text kept in `docs/archive/` | A script that compares the three files with `README.md` at commit `eefbd54` | Observed. The 5 ranges of lines are identical, once the links are made relative. 45 of the 46 headings of that README are in an archive or in the current README. The 46th is its table of contents, which is not kept. |
| 9.14 | The links | A script on 42 Markdown files (`README.md`, `frontend/README.md`, `CLAUDE.md`, `SECURITY.md` and `docs/`): every relative link and every anchor | Observed. 255 links, none broken. |
| 9.15 | The figures of the README | A script that looks for each figure of the README in [testing.md](testing.md) and [ci.md](ci.md) | Observed. The figures of the README (84 tests in 10 suites, 10 end-to-end tests, the four coverage rates, run #83 in 1 min 5 s) are those of the two documents. |
| 9.16 | The routes | A script that reads the decorators of the controllers and the table of [api.md](api.md) | Observed. 11 routes on each side, the same. |
| 9.17 | The open items | A script that reads the 38 items of [backend-evolutions.md](backend-evolutions.md) and the tables of [next-steps.md](next-steps.md) | Observed. The 11 items of next-steps.md are the items that are neither Done nor closed without code (item 12 is closed without code). |
| 9.18 | The index of the ADRs | A script that lists `docs/adr/` and reads [adr/README.md](adr/README.md) | Observed. The index lists the 24 ADRs and the template. No file is missing. |
| 9.19 | `.env` is ignored by Git | `git check-ignore -v backend/.env` and `git ls-files backend/.env` | Observed. The rule is line 3 of `.gitignore`, and no tracked file has that name. The commands do not open the file. |
| 9.20 | The pointers to the sections of the README | A script that searches `docs/` (outside `docs/archive/`) and `CLAUDE.md` for lines that name a section the README no longer has | Observed. 3 lines did: the introduction of [backend-evolutions.md](backend-evolutions.md) and the ADRs 0003 and 0007. Each now points to the page that has the text. |
| 9.21 | The versions and the scripts in `frontend/README.md` | A comparison with `frontend/package.json` | Observed. The file gave Next.js 16.4.0 where `package.json` has 16.4.6, and did not list the scripts `format` and `format:check`. The file now only points to [getting-started.md](getting-started.md#the-frontend). |
| 9.22 | The CI of the branch | The list of runs in the tab "Actions" of the repository | Observed. Run #78, commit `83b1bfe`, branch `feature/documentation`: success in 55 s. The badge of the README points to `main`. |
| 9.23 | The README on GitHub | The page of the README on the branch, in a browser | Observed. The badge, the image (2015 x 2012 pixels), the diagram with its 6 boxes, the quick start, the limits and the list of documents show. The 8 links to a heading lead to a heading. |
| 9.24 | The diagrams and the tables on GitHub | The pages `data-model.md`, `verification.md`, `api.md`, `history.md`, `adr/README.md`, `next-steps.md`, `getting-started.md`, `testing.md` and `ci.md`, in a browser | Observed. The diagram of `data-model.md` shows the 6 tables. The tables of the other pages show as tables, and a script found no raw table markup on 7 of them. |
| 9.25 | The links on GitHub | A script run in a browser on the 42 Markdown files of commit `83b1bfe`, read from GitHub: the relative links checked against the list of files of the repository, the links to a heading against the headings | Observed. 252 links to a file and 30 links to a heading, none broken, with the case of the names checked. The ids of the headings, as the script computes them, are the same as on 4 pages as GitHub shows them. 3 links were also clicked by hand. |
| 9.26 | The security pages | The tab "Security and quality" of the repository and the page of `SECURITY.md` on the branch, in a browser, not signed in | Observed. The green button "Report a vulnerability" shows. The page says "No security policy detected", because `SECURITY.md` was not in `main` yet. The page of `SECURITY.md` shows its text. |
| 9.27 | The merge of the lot | The page of pull request #13 and the list of runs of the tab "Actions" | Observed. 23 commits were merged into `main` by the commit `2e1caa3` on 2026-12-14. The CI run #83 on that commit succeeded in 1 min 5 s. |
| 9.28 | The README and the security policy on `main` | The home page of the repository and the tab "Security and quality", in a browser, not signed in | Observed. The README shows with its 6 sections and the image, and its 8 links to a heading lead to a heading. The right column lists "Readme", "MIT license" and "Security policy". The tab shows the text of `SECURITY.md` and the green button "Report a vulnerability". |

## Lot 10. Frontend tests

The checks were made on 2026-12-14 and 2026-12-15, on Windows 11 with PowerShell, unless another date is given.

### The behaviour and the figures

| Id | What | Where and how | Result |
|---|---|---|---|
| 10.1 | The checks of the frontend | The commands of [testing.md](testing.md), with Node v22.23.4 and pnpm 10.11.0 | Observed (2026-12-15). `pnpm --filter frontend test` ran 20 suites and 346 tests, all passed, in 53.0 s (53.8 s with `--verbose`). The lint printed nothing, `format:check` printed "All matched files use Prettier code style!", and the build listed the same 6 routes and the proxy as before the tests. |
| 10.2 | The coverage of the frontend | `pnpm --filter frontend test:cov` | Observed. 92.39 % of statements, 96.93 % of branches, 96 % of functions and 92.39 % of lines. Three files are at 0 %: `app/page.tsx`, `components/AppHeader.tsx` and `components/BrandMark.tsx`. Three files have branches that are not covered: the tokens page (95.5 %), the transfer page (94.44 %) and `lib/api.ts` (95 %). The tables are in [testing.md](testing.md). |
| 10.3 | Item 35, the test seen failing | The test "removes the previous result for an invalid account ID", run before and after the fix of `handleLookup` | Observed. Before the fix: 44 tests passed and 1 failed, because the previous card (`MTK`) was still in the page. After it: all passed, 310 tests in the whole frontend. |
| 10.4 | The lint and the folder `coverage` | `pnpm --filter frontend lint` after `test:cov` | Observed. Before the change of `frontend/eslint.config.mjs`, the lint printed one warning, `Unused eslint-disable directive (no problems were reported)`, on `coverage/lcov-report/block-navigation.js`, a file that `test:cov` generates (17.1 s). After the change (`coverage/**` in `globalIgnores`, commit `2bcc501`), with the folder still there, it printed nothing (11.5 s). The CI does not run `test:cov`, so it never saw the warning. |
| 10.5 | A test that exceeded its timeout | A full run of `pnpm --filter frontend test` (2026-12-15), then the test alone and two more full runs | Observed. In one full run, the test `sends no memo when the field only has spaces` of the topics page exceeded the timeout of 5 seconds (264 tests passed out of 265). Alone it took 247 ms, and the two full runs after it passed all 265 tests. The cause was not found. The timeout was raised to 15 seconds (`testTimeout` in `frontend/jest.config.mjs`). |
| 10.6 | The helper of the leak tests | `frontend/lib/test-utils.spec.tsx`, 15 tests | Observed. All passed. The helper sees a value in `localStorage` (the secret or another one), a value in `sessionStorage`, a cookie, the secret in the URL, the secret in each of the five `console` methods that it watches (`log`, `info`, `warn`, `error`, `debug`) and the secret inside an object given to the console. It does not fail on an object that refers to itself, and it gives the console back when the mocks are restored. |
| 10.7 | The leak tests of the pages | 5 tests: the accounts page (2), the transfer page (1) and the tokens page (2) | Observed. All passed: a private key typed in a page is not in `localStorage`, `sessionStorage`, the cookies, the URL or the calls to `console`. No page was changed to leak a key, so none of the five tests was seen failing on a real leak. |
| 10.8 | The Content Security Policy of the proxy | `frontend/proxy.spec.ts`, 16 tests, in Node | Observed. All passed: the header of the response, seven fixed directives (`default-src`, `img-src`, `font-src`, `object-src`, `base-uri`, `form-action`, `frame-ancestors`), the calls allowed to the application and the API only, a new nonce for each request, the same nonce for the scripts and the styles, the policy in the headers of the request, no `eval` and no inline script outside development, only the styles with the nonce outside development, and `eval` and inline styles in development (the tests set `NODE_ENV` with `jest.replaceProperty`). |
| 10.9 | The check of a private key with the real SDK | `frontend/lib/account-key.spec.ts`, 21 tests, in Node | Observed. All passed with `@hashgraph/sdk` loaded in the Node environment of Jest: a raw Ed25519 key and a raw ECDSA key, the two DER forms, the prefixes `0x` and `0X`, spaces and a line break around the key, the mismatches between a key and the type of the account, and the texts that cannot be read. Nothing is logged for a text that cannot be read. |
| 10.10 | What the specs need from Jest, Next.js and React | The specs of `lib/` and of the pages | Observed. All passed. `jest.mock` with a factory works under `next/jest`. `fetch` is replaced on `globalThis` in the specs of `lib/`. `NEXT_PUBLIC_API_URL` is read again once the modules are reset (2 tests of `lib/api.spec.ts`). React 19 lets the error of `useActiveAccount` used outside its provider reach the test. |
| 10.11 | The lockfile of the lot | `git diff --numstat main..HEAD -- pnpm-lock.yaml`, with `main` at `87d6223` | Observed (2026-12-15). 592 lines added and 38 removed, by `pnpm install` after the dev dependencies of the tests were added. |
| 10.12 | The Node requirements of Vitest and jsdom | The migration guide of Vitest 5 and the `package.json` of jsdom 31.0.1, read by the assistant | Observed (2026-12-15). Vitest 5.0, published on 2026-09-03, needs Vite 6.4.0 or later and Node.js 22.12.0 or later. jsdom 31.0.1 needs Node.js 22.22.2 or later in the line 22, 24.15.0 or later in the line 24, or 26.0.0 or later. Node v22.23.4 meets both. |
| 10.13 | What the lot changed outside the specs and the documents | `git diff --name-only main..HEAD`, on the commits up to `2bcc501` | Observed (2026-12-15). 20 spec files were added, and 8 other files changed: `.github/workflows/ci.yml`, `frontend/app/accounts/page.tsx` (item 35), `frontend/eslint.config.mjs`, `frontend/jest.config.mjs`, `frontend/jest.setup.ts`, `frontend/lib/test-utils.tsx`, `frontend/package.json` and `pnpm-lock.yaml`. Nothing changed in `backend/`, in the root `package.json` or in `pnpm-workspace.yaml`. |

### The documents

| Id | What | Where and how | Result |
|---|---|---|---|
| 10.14 | The links | A script on the 43 Markdown files (`README.md`, `frontend/README.md`, `CLAUDE.md`, `SECURITY.md`, `docs/` and the ADRs): every relative link and every anchor | Observed. 284 links, none broken. |
| 10.15 | The figures of the README | A script that looks for each figure of the section "What is shown" of the README in [testing.md](testing.md) | Observed. The figures of the README (84 tests in 10 suites, 10 end-to-end tests, the four coverage rates of the backend, 346 frontend tests in 20 suites, the four coverage rates of the frontend) are in testing.md. The README gives no number of run: it points to the badge and to [ci.md](ci.md). |
| 10.16 | The open items | A script that reads the 39 items of [backend-evolutions.md](backend-evolutions.md) and the tables of [next-steps.md](next-steps.md) | Observed. The 11 items of next-steps.md (6, 7, 8, 14, 23, 33, 34, 36, 37, 38 and 39) are the items that are neither Done nor closed without code (item 12 is closed without code). Item 35 is Done and item 39 is Open. |
| 10.17 | The index of the ADRs | A script that lists `docs/adr/` and reads [adr/README.md](adr/README.md) | Observed. The folder holds the 25 ADRs and the template, and the index lists the 25. No file is missing. |
| 10.18 | The tests and the documents hold no key | A script that looks for 64 hexadecimal characters or more, the DER headers of a private key and PEM blocks in the 45 files of the specs, the helper, the Jest files and the files changed in this lot; `git ls-files frontend` for a file named `.env` | Observed. No match. No `.env` file is tracked in `frontend/`. The command lists names only and does not open any file. |

### The CI

| Id | What | Where and how | Result |
|---|---|---|---|
| 10.19 | The runs of the CI for this lot | The list of runs of the workflow and the pages of runs #87, #88 and #89 on GitHub, not signed in, in the built-in browser; screenshots of the author for the steps and the log of `setup-node` of run #89 and for the step `Frontend tests` of run #87 | Observed (2026-12-15). Run #87 (push of `daa78c2`, the first run of the branch `feature/frontend-tests`), run #88 (pull request #15 opened) and run #89 (push of the merge `3259444` on `main`) succeeded, in 59 s, 1 min 2 s and 1 min 31 s. The step `Frontend tests` took 8 s in run #87 (20 suites, 346 tests passed) and 13 s in run #89. Each run has one warning, about Node.js 20. Run #89 used Node v22.23.5. No failing frontend test was provoked. |

## Lot 11. Docker Compose

The checks were made on 2026-12-16 and 2026-12-17, on Windows 11 with PowerShell and Docker Desktop (Docker 29.6.1, Compose v5.2.0), and in Edge, unless another date is given. The backend talks to the Hedera testnet.

### The behaviour and the figures

| Id | What | Where and how | Result |
|---|---|---|---|
| 11.1 | The build of the two images | `docker compose build` in PowerShell | Observed (2026-12-16). The two images were built, exit code 0, in 1040.9 s. The stages ran in parallel. Messages were printed during the build (warnings of debconf about Readline, a pnpm update notice, the telemetry notice of Next.js): they were seen and not examined. That each build reads its own ignore file (`Dockerfile.dockerignore`) was deduced from the output and not tested on its own. |
| 11.2 | The start and the stop of the stack | `docker compose up`, then `docker compose up -d` after `docker compose down`, after `docker compose down -v` and after `docker desktop start`; `docker compose ps`; `docker compose stop` and Ctrl+C | Observed. The backend reaches `Healthy` after 13.2 s (after `down`, 2026-12-16), 6.8 s (after `down -v`, 2026-12-16) and 24.0 s (after the start of Docker Desktop, 2026-12-17; the frontend started at 24.4 s). The frontend prints `Next.js 16.4.6` and `Ready in 1459ms`. `ps` shows the backend `Up (healthy)`, the frontend `Up`, and both ports published on `127.0.0.1`. `docker compose stop` took 0.8 s and 0.5 s, `docker compose down` 1.3 s each time, and Ctrl+C on the foreground stack about 18 s once and about 2 s in another run. |
| 11.3 | The database in the volume | `ls -la /data` in the backend container | Observed (2026-12-16). `hedera-wallet.db` is there, 32768 bytes, owned by `node`. |
| 11.4 | The API from the host | `curl.exe -i http://localhost:3000/` | Observed (2026-12-16). Status 200, header `X-Powered-By: Express`, and the CORS header names `http://localhost:3001`. |
| 11.5 | The pages in production mode | Edge, `http://localhost:3001`, tabs Network, Console and Issues | Observed. In a normal window (2026-12-16): the home page displays with its styles and the console is empty. The CSP header has a nonce, no `unsafe-eval` and `connect-src 'self' http://localhost:3000`. The Issues panel shows only the warning of item 37, with the same counts as in development mode (4 on `/accounts`, 7 on `/tokens`, 11 on `/topics`). A `ping` request and an `.img` file were also seen in the Network tab. In a private window (2026-12-17), a reload of the home page makes 19 requests, all with status 200 (the document, 2 fonts, 1 stylesheet, 6 scripts, the favicon and 8 prefetch requests of the four pages), and the console shows no problem. The `ping` and the `.img` file are not among them. Their origin was not established. |
| 11.6 | The persistence of the data | `docker compose down`, then `docker compose up -d`; then `docker compose down -v` and `docker compose up -d`; `GET /tokens` | Observed (2026-12-16). After `down` and `up -d`, the token created before is still there with the same `createdAt` (`2026-12-16T09:56:04.000Z`). After `down -v`, the list is empty (`"total":0`): the volume was deleted. |
| 11.7 | The creation of an account and of a token | The pages Accounts and Tokens in the stack | Observed (2026-12-16). Account `0.0.11895017` created with 10 HBAR. Token `0.0.11895050`, "Compose Test Token" (CTT), supply 1000, 0 decimals, created. |
| 11.8 | A transfer of HBAR | The page Transfer, account `0.0.11895017` active, 1 HBAR to `0.0.11504375`; transaction read on the mirror node of the testnet | Observed (2026-12-17). The page shows SUCCESS, transaction `0.0.6106565@1797497019.688598320`. The mirror node shows CRYPTOTRANSFER, SUCCESS, -100000000 tinybars on `0.0.11895017` and +100000000 on `0.0.11504375`. The fee, 444444 tinybars, was paid by the operator account `0.0.6106565`. Consensus at 1797497024.241134104. |
| 11.9 | A topic and a message | The page Topics: topic with the memo "Compose Topic", one message, "Load messages"; topic and messages read on the mirror node | Observed (2026-12-17). Topic `0.0.11908356` created: not deleted, no admin key, no submit key, created at 1797497107.295161104. The message "Msg test compose" was published (transaction `0.0.6106565@1797497135.783841363`). The mirror node shows 1 message, sequence 1, base64 `TXNnIHRlc3QgY29tcG9zZQ==`, payer `0.0.6106565`, consensus at 1797497144.075910104 (2026-12-17 08:45:44 UTC, computed). "Load messages" shows the same text, the same date and the same transaction ID. No red line in the console. |
| 11.10 | The association of a token and a transfer of tokens | The page Tokens: association of `0.0.11895050` to `0.0.11895017`; then, with the operator account active, a transfer of 10 units to `0.0.11895017`; both read on the mirror node | Observed (2026-12-17). The association shows SUCCESS; the mirror node shows a balance of 0 and `automatic_association: false`, created at 1797497271.995939104. The transfer shows SUCCESS, transaction `0.0.6106565@1797497461.283899312`; the mirror node shows CRYPTOTRANSFER, SUCCESS, -10 on `0.0.6106565` and +10 on `0.0.11895017`, and a fee of 2222222 tinybars. The operator account holds the supply because it is the treasury of the token (`tokens.service.ts`, `setTreasuryAccountId`). |
| 11.11 | The line `Patching Protobuf Long.js instance...` in the console | The console in the private window, 2026-12-17; search in `node_modules` | Observed. It is the only line of the console. From the code: the text is in `@hashgraph/proto` and in `dist/umd.js` of `@hashgraph/sdk` 2.81.0, so the SDK prints it. Whether it is also printed in development mode was not checked. |
| 11.12 | The build argument `NEXT_PUBLIC_API_URL` | `docker build -f frontend/Dockerfile --build-arg NEXT_PUBLIC_API_URL=http://localhost:3999 -t hedera-wallet-frontend-url-test .`, a temporary container on `127.0.0.1:3002`, `grep -rl` in `.next/static` | Observed (2026-12-17). The build took 337.8 s: only `pnpm --filter frontend build` ran (302.8 s), the install and the `COPY` came from the cache. The CSP of the container has `connect-src 'self' http://localhost:3999`. The search lists `localhost:3999` in three chunks (the listing was limited to 3 lines) and `localhost:3000` in none. The container was stopped (`--rm`), the test image was removed, and `docker compose ps` shows the stack untouched. A real call from the page to a backend on port 3999 was not made. |
| 11.13 | The storage of the browser | Edge, tab Application, `http://localhost:3001` | Observed. In a private window (2026-12-17), Local storage, Session storage, Cookies and IndexedDB are empty before an account is activated, and still empty with account `0.0.11895017` active (the key field was emptied after the activation); Private state tokens, Cache storage and Storage buckets have no entry. In a normal window (2026-12-16), Cookies is empty and IndexedDB holds a database named `WALLET_CONNECT_V2_INDEXED_DB`, which [ADR 0019](adr/0019-check-of-the-account-and-its-key-at-activation.md) already notes as absent from a private window. The code of the repository has no WalletConnect (`git grep`). The content of that database was not opened. |

### The documents

| Id | What | Where and how | Result |
|---|---|---|---|
| 11.14 | The links | A script on the 44 Markdown files (`README.md`, `frontend/README.md`, `CLAUDE.md`, `SECURITY.md`, `docs/` and the ADRs), the new ADR included: every relative link and every anchor, the links inside code left out | Observed (2026-12-17). 306 links to a file and 39 links to a heading, none broken. |
| 11.15 | The tables | A script on the 12 Markdown files changed in this lot: the number of columns of each row against its header, the pipes inside code left out | Observed. No row has a number of columns different from its header. |
| 11.16 | The figures of the README | A script that looks for each figure of the section "What is shown" of the README in [testing.md](testing.md) | Observed. The figures of the README (84 tests in 10 suites, 10 end-to-end tests, the four coverage rates of the backend, 346 frontend tests in 20 suites, the four coverage rates of the frontend) are in testing.md. The README gives no number of run. |
| 11.17 | The open items | A script that reads the 40 items of [backend-evolutions.md](backend-evolutions.md) and the tables of [next-steps.md](next-steps.md) | Observed. The 13 items of next-steps.md (6, 7, 8, 14, 23, 33, 34, 36, 37, 38, 39, 40 and 41) are the items that are neither Done nor closed without code (item 12 is closed without code). Items 40 and 41 are the two opened in this lot. |
| 11.18 | The index of the ADRs | A script that lists `docs/adr/` and reads [adr/README.md](adr/README.md) | Observed. The folder holds the 26 ADRs and the template, and the index lists the 26. No file is missing. |
| 11.19 | The files hold no key | A script that looks for 64 hexadecimal characters or more, the DER headers of a private key and PEM blocks in the 17 files changed or added in this lot (`compose.yaml`, the two Dockerfiles, the ignore file of the frontend, the workflow and 12 files of documentation); `git ls-files` for a file named `.env` | Observed. No match. No `.env` file is tracked. The script prints names and line numbers only, and does not open any `.env` file. |
| 11.20 | The pages on GitHub | The pages `docs/history.md`, `docs/adr/0026-docker-compose.md`, `docs/verification.md` and `docs/adr/README.md` on the branch `feature/docker-compose` (commit `a45e6f1`), in the built-in browser; a script run in the page | Observed (2026-12-17). `history.md` shows its 6 sections and its 6 tables as tables, and the heading of section 6 has the id `user-content-6-docker-compose-december-2026`; the link "section 6" of the table of the lots points to `#6-docker-compose-december-2026`. `0026-docker-compose.md` shows its title, its status, its date and its 5 sections. `verification.md` shows the rows of lot 11 in tables of 4 columns, with no raw table markup, and the 4 new points of "Not tested". `adr/README.md` shows the 26 ADRs in one table, and the row of ADR 0026 links to the ADR and to the section 6 of `history.md`. GitHub answered with a 429 to the requests that the script made to follow the links of ADR 0026, so those links were checked by the script of 11.14 only. |

### The CI

| Id | What | Where and how | Result |
|---|---|---|---|
| 11.21 | The run of the CI for this lot | The page of run #93 on GitHub; screenshots of the run, of its annotations and of the steps of the job `docker` | Observed (2026-12-17). Run #93 (push of `ed16b21` on `feature/docker-compose`, the first run of the job `docker`) succeeded in 1 min 47 s: the job `test` in 1 min 15 s and the job `docker` in 1 min 43 s. The steps of `docker`: `Backend image build` 42 s, `Frontend image build` 50 s, `Docker version` 2 s, `Images` 0 s. The run has two warnings, both about Node.js 20: three actions in `test` and `actions/checkout@v4` in `docker`. |

## Not tested

- The quick start from a clone made from GitHub.
- The cases listed in "Not tested" of [api.md](api.md).
- A failure of a unit test, of the lint, of the format check, of the end-to-end test or of a frontend step in the CI ([ci.md](ci.md)).
- A real leak of a private key in a page: the five leak tests of the pages were not seen failing (10.7).
- The browser build of the SDK under Jest: the tests load the Node build only. The check of the text typed as a key, which comes before the call to the SDK, is tested.
- The frontend in a real browser: the layout, the CSS and the contrast of the colours (item 36) are not covered by the tests.
- The half of item 35 about a truncated account ID, which cannot be fixed, and item 39, which was read in the code and not run.
- The cause of the timeout seen once in a full run (10.5).
- The warnings about peer dependencies of `@hashgraph/sdk` (`bn.js`, `react-native`, `protobufjs`) that `pnpm install` printed on 2026-12-14, after Jest was added: whether they were there before was not checked.
- The 592 lines added to `pnpm-lock.yaml`: they were not read one by one (10.11).
- Vitest: it was not tried ([ADR 0025](adr/0025-jest-and-react-testing-library-for-the-frontend-tests.md)).
- The cause of the stop of the stack by Ctrl+C that took about 18 s once and about 2 s in another run (11.2): it was not investigated.
- The start of the stack (`docker compose up`) in the CI, and the build of the images from a clone made without `backend/.env`.
- A real call from the page to a backend on another URL than `http://localhost:3000` (11.12).
- The size of the two images.
