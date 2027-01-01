# Continuous integration

One GitHub Actions workflow, [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), runs the checks of the repository on every push and every pull request ([ADR 0006](adr/0006-github-actions-continuous-integration.md)). A status badge at the top of the [README](../README.md) shows the result on `main`.

## How it runs

- **Triggers:** `push` and `pull_request`.
- **Permissions:** `contents: read` only. The workflow uses no secret. The three checkouts set `persist-credentials: false`, so the token of the job is not left in the git configuration of the runner.
- **Concurrency:** a new run on the same branch cancels the previous run that is still in progress.
- **Jobs:** three jobs on `ubuntu-latest`, `test`, `docker` and `stack`. They run in parallel.

## The steps

The job `test` checks out the repository, sets up pnpm at the version given by `packageManager`, sets up Node.js 22 with the pnpm cache, and runs `pnpm install --frozen-lockfile`. Then it runs nine checks, in this order:

1. The backend: unit tests, lint, format check, end-to-end test, build.
2. The frontend: lint, format check, tests, build.

The commands are in [testing.md](testing.md), and `ci.yml` is the reference. A failed step stops the job: the steps after it do not run.

The job `docker` checks out the repository, prints the Docker version, builds the backend image with `docker build -f backend/Dockerfile`, builds the frontend image with `docker build -f frontend/Dockerfile`, then lists the images. It uses `docker build` and not `docker compose build`. It pushes nothing and starts no container. The images are those of [`compose.yaml`](../compose.yaml) ([ADR 0026](adr/0026-docker-compose.md)).

The job `stack` is limited to 15 minutes (`timeout-minutes: 15`). It checks out the repository, sets up pnpm and Node.js 22 like `test`, and runs `pnpm install --frozen-lockfile --filter backend`. Then it creates a throwaway `backend/.env`: a public key generated with `@hashgraph/sdk` (the private key is not kept), the account ID `0.0.1`, a placeholder that is not the operator account of the project, and fake credentials of Vault. From the code, Vault starts with the stack but is not initialized, so nothing is signed. It also creates a throwaway root `.env` with the two passwords of Keycloak, drawn with `openssl rand` and masked in the logs. The job prints the Docker Compose version, starts the stack with `docker compose up -d --build`, and waits for the backend on `http://127.0.0.1:3000/` and then for the frontend on `http://127.0.0.1:3001/`: up to 60 tries, 2 s apart, with `curl --silent --fail`. A step that runs only on failure prints `docker compose ps` and `docker compose logs`. A last step, which always runs, stops the stack with `docker compose down -v`. Then it calls `GET /tokens`, a route that reads the database: without a token it expects 401, and with the token of `reader-demo` it expects 200, with up to 90 tries while Keycloak and its accounts get ready (check of level 2, part 12d). The job `docker` is unchanged and does not start Keycloak.

## Supply chain

Part 12b of lot 12 fixes what the build and the CI download and sets how the updates arrive. It covers the threats T12, T13 and T15 of the [threat model](threat-model.md).

### What is pinned

- **Base images.** Both Dockerfiles start from `node:22.24.0-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298` (Debian 13). Until 2026-12-23 they started from `node:22.24.0-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e`; on 2026-12-21 that digest was the one of the tags `22-bookworm-slim` and `22.24.0-bookworm-slim` on Docker Hub. The image was changed because the prebuilt binary of `sqlite3` 6.0.1 asks for `glibc` 2.38 and Debian 12 has 2.36 (see [known-vulnerabilities.md](known-vulnerabilities.md)). The digest of the new tag is the one returned by the Docker Hub API (last update of the tag on 2026-12-19), and `docker compose build` accepted it on 2026-12-23. To update the image, the tag and the digest are changed together.
- **Dockerfile syntax.** The first line of both Dockerfiles is `# syntax=docker/dockerfile:1.29.0@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183`. Tested locally on 2026-12-21: `docker build` of both images and `docker compose up --build` ran without error, and the line was resolved from Docker Hub in 15.0 s.
- **Actions.** The three actions of `ci.yml` are pinned to a full commit, with the tag in a comment (`# v7.0.1`): `actions/checkout` `3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1), `pnpm/action-setup` `73e46992e05b19abd31f2f3c20e0e7370d762115` (v6.1.1), `actions/setup-node` `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` (v7.2.0), as read in `ci.yml` on 2026-12-23. On 2026-12-21 they were the three commits of the v4 tags (`11d5960a`, `b906affc` and `49933ea5`). A tag can be moved or deleted, a commit cannot. The GitHub documentation recommends this pinning.
- **Checkout credentials.** The three checkouts set `persist-credentials: false`.

### Updates with Dependabot

[`.github/dependabot.yml`](../.github/dependabot.yml) has four blocks: `npm` on `/`, `docker` on `/backend` and `/frontend`, `docker-compose` on `/` for the image of Keycloak, and `github-actions` on `/`. Each block runs weekly, allows 3 open pull requests, and sets a `cooldown` of 7 days. There is no grouping and no automatic merge: every pull request is read and merged by hand. The file takes effect once it is on `main`.

### Protection of `main`

The ruleset `protect-main` was created on 2026-12-21 in the GitHub interface (read on the screenshots of the page, 2026-12-21). It is active and targets `main`. It restricts the deletion of the branch, blocks force pushes, requires a pull request (0 approvals, the method "Merge" only) and requires the checks `test`, `docker` and `stack` from GitHub Actions. The bypass list is empty. The option "Require branches to be up to date before merging" is off.

### Settings of the repository

Set in the GitHub interface on 2026-12-21 and read on screenshots:

- **On:** dependency graph, Dependabot alerts, malware alerts, Dependabot security updates, secret scanning alerts, push protection, and the default setup of CodeQL (languages GitHub Actions and JavaScript/TypeScript, query suite Default, scans on push and pull request to `main` and weekly).
- **Off:** grouped security updates and automatic dependency submission.
- **Already on before:** private vulnerability reporting and the security policy.

CodeQL: run #1 of 2026-12-21 (1 min 15 s, success) and run #2 of 2026-12-22, started at 03:04 UTC by the schedule (1 min 30 s, success). Source: the list of runs of the tab "Actions". Four alerts of code scanning were open on 2026-12-21, all in `frontend/lib/test-utils.spec.tsx` (lines 12, 48, 64 and 72). That file writes the fake value `not-a-real-private-key` to `localStorage`, `sessionStorage` and a cookie on purpose, to test the helper that detects leaks. The four alerts were dismissed on 2026-12-23 in the GitHub interface, with the reason "used in tests" and a comment (read on screenshots of the alerts). Whether a dismissal holds after a later change of the file was not tested. The runs #11 and #12 of CodeQL succeeded (read on a screenshot of the list of runs, 2026-12-24).

### Dependency alerts on 2026-12-21

GitHub reported 58 open Dependabot alerts (2 critical, 34 high, 16 moderate, 6 low, in the message of a push of 2026-12-21), on 12 packages. The counts below are those of the filter "Package" of the page of the alerts. The versions are those resolved in `pnpm-lock.yaml`, not the ranges that the packages accept.

| Package | Alerts | Required by (in `pnpm-lock.yaml`) |
|---|---|---|
| `tar` | 25 | `sqlite3` 5.1.7, `node-gyp` 8.4.1 and `cacache`, all on `tar` 6.2.1 |
| `protobufjs` | 13 | `@hashgraph/sdk` 2.81.0 and `@hashgraph/proto` (8.0.1), `@grpc/proto-loader` (7.6.6) |
| `@grpc/grpc-js` | 4 | `@hashgraph/sdk` 2.81.0 (1.12.6) |
| `cross-spawn` | 3 | `eslint`, `execa`, `foreground-child` (7.0.6) |
| `glob` | 3 | `jest`, `@nestjs/cli`, `@react-native/codegen`, `cacache` (7.2.3, 10.5.0, 13.0.6, 13.0.7) |
| `minimatch` | 3 | `eslint` and its plugins, `glob` 7.2.3, `@typescript-eslint/typescript-estree` (3.1.5, 9.0.9, 10.2.6, 11.0.9) |
| `image-size` | 2 | `metro` 0.82.5 (1.2.1) |
| `@babel/core` | 1 | many Babel plugins (7.28.0, 7.29.13) |
| `@tootallnate/once` | 1 | `http-proxy-agent` 4.0.1 (1.1.2) |
| `elliptic` | 1 | `@ethersproject/signing-key` (6.6.1), itself required by `@ethersproject/transactions`; the chain was not followed further |
| `terser` | 1 | `metro-minify-terser`, `terser-webpack-plugin` (5.51.2) |
| `zod` | 1 | `eslint-plugin-react-hooks`, `zod-validation-error` (4.6.5) |

- The 6 alerts shown first, sorted by severity, are all marked "Transitive". The others were not read. Which alerts concern code that runs in the application, and which only the development tools, is not established.
- `@hashgraph/sdk` 2.81.0 (published 2026-03-13) was the latest stable version on the npm registry on 2026-12-21. It pins `@grpc/grpc-js` to 1.12.6 and `protobufjs` to 8.0.0. The repository already overrides `protobufjs@8.0.0` to `8.0.1` (`pnpm.overrides` of the root `package.json`).
- `sqlite3` 6.0.1 (published 2026-03-12) exists. It requires `tar` `^7.5.10` and Node.js 20.17.0 or later, where the version used here, 5.1.7, requires `tar` `^6.1.11`. Whether it fixes the 25 alerts, and whether it works with `typeorm` 0.3.31 and the images, was not tested.
- Nine runs "Dependabot Updates" of 2026-12-21 failed (one per package: `zod`, `glob`, `@babel/core`, `protobufjs`, `tar`, `@grpc/grpc-js`, `@tootallnate/once`, `minimatch`, `image-size`). For `image-size` and `minimatch`, the page of Dependabot says that no non-vulnerable version can be installed (`image-size`: 1.2.1 is the latest installable, 2.0.3 the earliest fixed; `minimatch`: 3.1.5 and 11.0.10). The other seven were not read.
- The correction of the alerts was a separate step after part 12b (decided on 2026-12-22). It was made on 2026-12-23: the figures, the changes and the register of the 30 remaining alerts are in [known-vulnerabilities.md](known-vulnerabilities.md). The record above is kept as it was on 2026-12-21.

## Runs

| Run | What | Result | Observed |
|---|---|---|---|
| #149 | Run of 2026-12-26, started by the push of the commit `e3d2489` on the branch `feature/auth-backend` (the refusals announced in Swagger). | Success. 2 min 55 s in all, `stack` 2 min 47 s. In the step of `stack` that calls the protected route: `Without a token: 401`, then `With the token of a reader: 200`. The rest of the logs was not read. | 2026-12-26, in the list of runs, then on a screenshot of the log taken from a signed-in browser. |
| #148 | Run of 2026-12-25, started by the push of the commit `e398805` on the branch `feature/auth-backend` (the button "Authorize" of Swagger). | Success. 2 min 43 s in all. The jobs were not read. | 2026-12-26, in the list of runs. |
| #147 | Run of 2026-12-25, started by the push of the commit `f6d038e` on the branch `feature/auth-backend`. It is the first run of the job `stack` with the call to a protected route. | Success. 3 min 4 s in all: `test` 1 min 29 s, `docker` 2 min 8 s, `stack` 2 min 56 s. The logs were not read. | 2026-12-25, on the page of the run. |
| #139 to #142 | Runs of 2026-12-23 on the pull requests #21 and #22 of Dependabot, after Dependabot had updated its two branches (commits `17110db` in `/frontend` and `166fe66` in `/backend`, about 20:20 UTC): they now move `node` from 22.24.0-trixie-slim to 26.15.0-trixie-slim. The names of the branches still say bookworm. | Failure. 1 min 27 s, 1 min 36 s, 1 min 19 s and 1 min 30 s. The logs were not read, so whether the cause is still the one of the runs #110 and #111 is not established. | 2026-12-24, on a screenshot of the list of runs. |
| #136, #137, #138 | Runs of 2026-12-23 of part 12b+: the push of the commit `8e367ee` on the branch `fix/dependency-alerts` (#136), pull request #29 (#137) and the push of the merge commit `d4a7acf` on `main` (#138). | Success. 2 min 16 s, 2 min 25 s and 2 min 5 s. The jobs were not read. | 2026-12-24, on a screenshot of the list of runs. |
| #135 | Run of 2026-12-23, started by the push of the merge commit `7a955d8` on `main` (the merge of pull request #27 of Dependabot, `dotenv` 17.4.2 to 18.0.10). It is the last of the six merges of pull requests of Dependabot. | Success. 2 min 53 s in all: `test` 1 min 26 s, `docker` 2 min 46 s, `stack` 2 min 16 s. The page of the run shows no annotation, so the warnings about Node.js 20 of the earlier runs are not there. | 2026-12-23, on the page of the run. |
| #124, #125, #128, #129, #134 | Runs of 2026-12-23, started between 08:54 and 09:17 UTC by the push of the merge commits of the pull requests #24, #25, #23, #26 and #28 of Dependabot on `main` (`actions/checkout` to 7.0.1, `actions/setup-node` to 7.2.0, `pnpm/action-setup` to 6.1.1, `globals` to 17.15.0, `eslint-config-next` to 16.5.2). | Success. 2 min 20 s, 2 min 14 s, 2 min 21 s, 1 min 59 s and 2 min 31 s. The jobs were not read. | 2026-12-23, in the list of runs and in the data of the runs on the GitHub API. |
| #110, #111 | Runs of 2026-12-22, started at 19:59 UTC by the opening of the pull requests #21 and #22 of Dependabot (`node` 22.24.0-bookworm-slim to 26.15.0-bookworm-slim, in `/backend` and `/frontend`). The pushes of the two branches had started the runs #108 and #109 a few seconds before, which failed too (1 min 2 s and 1 min 40 s). Both pull requests are still open. | Failure in 3 min 8 s and 2 min 8 s, computed from the start and the last update of the runs. In the log of the job `docker` of #110 (screenshot), the step `Backend image build` fails after 20 s on `RUN corepack enable` (line 15 of the Dockerfile), on the image `node:26.15.0-bookworm-slim`, with `corepack: not found` and exit code 127. The steps `Frontend image build` and `Images` did not run. The documentation of Node.js says that Corepack is no longer distributed starting with Node.js v25. The job `stack` failed too (23 s and 33 s in the checks of the pull request #21); its log was not read. The log of the job `docker` of #111 (screenshot, opened from the checks of the pull request #22) shows the same error in the step `Frontend image build`, after 4 s: `RUN corepack enable` (line 15 of the Dockerfile) fails with `corepack: not found` and exit code 127, and the step `Images` did not run. The job lasted 1 min 7 s; the log of the step `Backend image build` was not read. | 2026-12-23, in the list of runs, in the data of the runs on the GitHub API, in a screenshot of the log and in the documentation of Node.js. |
| #105, #106, #107 | Runs of 2026-12-22 of part 12b: the push of the commit `55223f0` on the branch (#105, 2 min 11 s), the opening of pull request #20 (#106, 2 min 37 s) and the push of the merge commit `b9aaca6` on `main` (#107, 2 min 43 s, merge of 2026-12-22). | Success. The jobs were not read. | 2026-12-23, in the list of runs and in the data of the runs on the GitHub API. |
| #104 | Run of 2026-12-21, started by the push of the commit `84e6f45` on the branch `feature/security-supply-chain`. It is the first run of the job `stack`. | Success. 2 min 12 s in all: `test` 1 min 11 s, `docker` 2 min 4 s, `stack` 2 min 1 s. Three warnings, all about Node.js 20: the three actions in `test`, the three actions in `stack` and `actions/checkout` in `docker`, with the pinned commits. | 2026-12-21, on the page of the run. |
| #97 | Run of 2026-12-17, started by the push of the merge commit `3fabb97` on `main` (the merge of pull request #17). | Success. 2 min 30 s in all, computed from the start and the last update of the run. The jobs were not read. | 2026-12-17, in the data of the run on the GitHub API. |
| #96 | Run of 2026-12-17, started by the opening of pull request #17 (event `pull_request`), on the commit `c1f4914`. | Success. 1 min 54 s in all, computed from the start and the last update of the run. On the page of the pull request, the job `test` took 48 s and the job `docker` 1 min (rounded by GitHub). | 2026-12-17, in the data of the run on the GitHub API and in a screenshot of the pull request. |
| #93 | Run of 2026-12-17, started by the push of the commit `ed16b21` on the branch `feature/docker-compose`. It is the first run of the job `docker`. | Success. 1 min 47 s in all, 1 min 15 s for the job `test` and 1 min 43 s for the job `docker`. In `docker`: `Backend image build` 42 s, `Frontend image build` 50 s, `Docker version` 2 s, `Images` 0 s. Two warnings, both about Node.js 20: three actions in `test` and `actions/checkout@v4` in `docker`. | 2026-12-17, on the page of the run and on the page of the job `docker`. |
| #89 | Run of 2026-12-15, started by the push of the merge commit `3259444` on `main` (the merge of pull request #15). | Success. 1 min 31 s in all, 1 min 27 s for the job `test`. The step `Frontend tests` took 13 s. `setup-node` used Node v22.23.5, found in the cache of the runner. One warning, the same as in run #87. | 2026-12-15, in the list of runs and on the page of the job. |
| #88 | Run of 2026-12-15, started by the opening of pull request #15 (event `pull_request`). | Success. 1 min 2 s in all, 59 s for the job `test`. One warning, the same as in run #87. | 2026-12-15, in the list of runs and on the page of the run. |
| #87 | Run of 2026-12-15, started by the push of the commit `daa78c2` on the branch `feature/frontend-tests`. It is the first run of this branch, so the first run of the step `Frontend tests`. | Success. 59 s in all, 56 s for the job `test`. The step `Frontend tests` took 8 s: Jest ran 20 suites and 346 tests, all passed, with 0 snapshots, in 7.381 s. One warning: GitHub says that Node.js 20 is deprecated and that `actions/checkout@v4`, `actions/setup-node@v4` and `pnpm/action-setup@v4` are forced to run on Node.js 24. | 2026-12-15, in the list of runs and on the page of the run. |
| #83 | Run of 2026-12-14, started by the push of the merge commit `2e1caa3` on `main` (the merge of pull request #13). | Success. 1 min 5 s in all. | 2026-12-14, in the list of runs of the tab "Actions". |
| #77 | Run of 2026-11-19, started by the push of the merge commit `eefbd54` on `main` (the merge of pull request #12). | Success. 53 s in all, 49 s for the job `test`. One warning: GitHub says that Node.js 20 is deprecated and that the actions that target it are forced to run on Node.js 24. | 2026-12-14, on the page of the run. |
| #71 | The merge of pull request #10 on `main`. | Success. 1 min 7 s for the job. The runner was Ubuntu 26.04.1 LTS and `setup-node` used Node v22.23.4, found in the cache of the runner. Two annotations: the warning about Node.js 20, and a notice about the label `ubuntu-latest`. | 2026-11-17, in ADR 0006. |
| #68 | The branch `scratch/ci-red-type`, commit `911e0de`, with a type error on purpose. | Failure in 54 s. The backend tests, lint, format check and end-to-end test passed. `Backend build` failed with `error TS2322` and exit code 1. The three frontend steps did not run. | 2026-10-16, in ADR 0006. |

## Limits

- The CI builds the two Docker images (job `docker`) and starts the stack (job `stack`), but does not deploy. It runs `pnpm test` and `pnpm --filter frontend test`, not the `test:cov` commands.
- `setup-node` uses the Node.js version found in the cache of the runner (`check-latest` is not set). That version can be behind the latest release.
- The workflow sets no cache for the images.

## Not tested

A failure of a unit test, of the lint, of the format check, of the end-to-end test or of a frontend step: none was provoked on purpose. Only the type error of run #68 was.

A failure of the job `docker` or of the job `stack` was not provoked on purpose. The job `stack` checks that the backend answers on `/`, that the frontend answers on its home page, and that `GET /tokens` answers 401 without a token and 200 with the token of a reader. It does not call a route that writes. The update of the image of Keycloak by Dependabot takes effect only once `dependabot.yml` is on `main`, so it was not seen. The logs of run #104 were not read, since they need a sign-in: the Docker Compose version and the duration of each step of `stack` are not known.

The version updates of Dependabot ran: it opened eight pull requests (#21 to #28) on 2026-12-22, between 19:59 and 20:03 UTC (the runs of their opening are listed above), and six were merged on 2026-12-23. Of the four points that were not established on 2026-12-21:

- Observed: `directory: "/"` of the block `npm` covers `backend/` and `frontend/`. `dotenv` and `globals` are declared in `backend/package.json` and `eslint-config-next` in `frontend/package.json`, and Dependabot opened a pull request for each (the files of the pull requests were not read).
- Not established: whether Dependabot updates the `# syntax` line of the Dockerfiles. No pull request for it was seen.
- Not established: whether the cooldown applies to the `node` image of Docker Hub.
- Not established: whether the limit of 3 open pull requests applies to each block or to each directory. The blocks `npm` (#26 to #28) and `github-actions` (#23 to #25) each reached 3 open pull requests, and the block `docker` had 2, one per directory.

The ruleset `protect-main` has not yet been seen refusing a push or a merge. Whether renaming a job of `ci.yml` blocks the merges until the ruleset is updated was not tested.
