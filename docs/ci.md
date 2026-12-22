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

The job `stack` is limited to 15 minutes (`timeout-minutes: 15`). It checks out the repository, sets up pnpm and Node.js 22 like `test`, and runs `pnpm install --frozen-lockfile --filter backend`. Then it creates a throwaway `backend/.env`: the key is generated with `PrivateKey.generateED25519()` of `@hashgraph/sdk`, masked in the logs with `::add-mask::`, and written with the account ID `0.0.1`, a placeholder that is not an account of the owner. The key is not linked to any account. The job prints the Docker Compose version, starts the stack with `docker compose up -d --build`, and waits for the backend on `http://127.0.0.1:3000/` and then for the frontend on `http://127.0.0.1:3001/`: up to 60 tries, 2 s apart, with `curl --silent --fail`. A step that runs only on failure prints `docker compose ps` and `docker compose logs`. A last step, which always runs, stops the stack with `docker compose down -v`. The job `docker` is unchanged. The check of `stack` is of level 1: both services answer. It makes no call to the API.

## Supply chain

Part 12b of lot 12 fixes what the build and the CI download and sets how the updates arrive. It covers the threats T12, T13 and T15 of the [threat model](threat-model.md).

### What is pinned

- **Base images.** Both Dockerfiles start from `node:22.24.0-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e`. On 2026-12-21 this digest was the one of the tags `22-bookworm-slim` and `22.24.0-bookworm-slim` on Docker Hub. To update the image, the tag and the digest are changed together.
- **Dockerfile syntax.** The first line of both Dockerfiles is `# syntax=docker/dockerfile:1.29.0@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183`. Tested locally on 2026-12-21: `docker build` of both images and `docker compose up --build` ran without error, and the line was resolved from Docker Hub in 15.0 s.
- **Actions.** The three actions of `ci.yml` are pinned to a full commit, with the tag in a comment (`# v4`): `actions/checkout` `11d5960a326750d5838078e36cf38b85af677262`, `pnpm/action-setup` `b906affcce14559ad1aafd4ab0e942779e9f58b1`, `actions/setup-node` `49933ea5288caeca8642d1e84afbd3f7d6820020`. A tag can be moved or deleted, a commit cannot. The GitHub documentation recommends this pinning.
- **Checkout credentials.** The three checkouts set `persist-credentials: false`.

### Updates with Dependabot

[`.github/dependabot.yml`](../.github/dependabot.yml) has three blocks: `npm` on `/`, `docker` on `/backend` and `/frontend`, and `github-actions` on `/`. Each block runs weekly, allows 3 open pull requests, and sets a `cooldown` of 7 days. There is no grouping and no automatic merge: every pull request is read and merged by hand. The file takes effect once it is on `main`.

### Protection of `main`

The ruleset `protect-main` was created on 2026-12-21 in the GitHub interface (read on the screenshots of the page, 2026-12-21). It is active and targets `main`. It restricts the deletion of the branch, blocks force pushes, requires a pull request (0 approvals, the method "Merge" only) and requires the checks `test`, `docker` and `stack` from GitHub Actions. The bypass list is empty. The option "Require branches to be up to date before merging" is off.

### Settings of the repository

Set by the owner in the GitHub interface on 2026-12-21 and read on screenshots:

- **On:** dependency graph, Dependabot alerts, malware alerts, Dependabot security updates, secret scanning alerts, push protection, and the default setup of CodeQL (languages GitHub Actions and JavaScript/TypeScript, query suite Default, scans on push and pull request to `main` and weekly).
- **Off:** grouped security updates and automatic dependency submission.
- **Already on before:** private vulnerability reporting and the security policy.

CodeQL: run #1 of 2026-12-21 (1 min 15 s, success) and run #2 of 2026-12-22, started at 03:04 UTC by the schedule (1 min 30 s, success). Source: the list of runs of the tab "Actions". Four alerts of code scanning were open on 2026-12-21, all in `frontend/lib/test-utils.spec.tsx` (lines 12, 48, 64 and 72). That file writes the fake value `not-a-real-private-key` to `localStorage`, `sessionStorage` and a cookie on purpose, to test the helper that detects leaks. The alerts are not dismissed.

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
- The correction of the alerts is a separate step after part 12b (decided on 2026-12-22).

## Runs

| Run | What | Result | Observed |
|---|---|---|---|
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

A failure of the job `docker` or of the job `stack` was not provoked on purpose. The job `stack` checks that the backend answers on `/` and that the frontend answers on its home page. No API call that reads the SQLite database is made there (to be examined in part 12d). The logs of run #104 were not read, since they need a sign-in: the Docker Compose version and the duration of each step of `stack` are not known.

The version updates of Dependabot have not run on this repository yet, because the file `dependabot.yml` was not on `main` on 2026-12-21 (only the security updates ran, see above). Four points are not established:

- whether `directory: "/"` of the block `npm` covers `backend/` and `frontend/` in the pnpm workspace;
- whether Dependabot updates the `# syntax` line of the Dockerfiles;
- whether the cooldown applies to the `node` image of Docker Hub;
- whether the limit of 3 open pull requests applies to each block or to each directory.

The ruleset `protect-main` has not yet been seen refusing a push or a merge. Whether renaming a job of `ci.yml` blocks the merges until the ruleset is updated was not tested.
