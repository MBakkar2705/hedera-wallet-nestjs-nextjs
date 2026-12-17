# Continuous integration

One GitHub Actions workflow, [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), runs the checks of the repository on every push and every pull request ([ADR 0006](adr/0006-github-actions-continuous-integration.md)). A status badge at the top of the [README](../README.md) shows the result on `main`.

## How it runs

- **Triggers:** `push` and `pull_request`.
- **Permissions:** `contents: read` only. The workflow uses no secret.
- **Concurrency:** a new run on the same branch cancels the previous run that is still in progress.
- **Jobs:** two jobs on `ubuntu-latest`, `test` and `docker`. They run in parallel.

## The steps

The job `test` checks out the repository, sets up pnpm at the version given by `packageManager`, sets up Node.js 22 with the pnpm cache, and runs `pnpm install --frozen-lockfile`. Then it runs nine checks, in this order:

1. The backend: unit tests, lint, format check, end-to-end test, build.
2. The frontend: lint, format check, tests, build.

The commands are in [testing.md](testing.md), and `ci.yml` is the reference. A failed step stops the job: the steps after it do not run.

The job `docker` checks out the repository, prints the Docker version, builds the backend image with `docker build -f backend/Dockerfile`, builds the frontend image with `docker build -f frontend/Dockerfile`, then lists the images. It uses `docker build` and not `docker compose build`. It pushes nothing and starts no container. The images are those of [`compose.yaml`](../compose.yaml) ([ADR 0026](adr/0026-docker-compose.md)).

## Runs

| Run | What | Result | Observed |
|---|---|---|---|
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

- The CI builds the two Docker images but does not start them and does not deploy. It runs `pnpm test` and `pnpm --filter frontend test`, not the `test:cov` commands.
- `setup-node` uses the Node.js version found in the cache of the runner (`check-latest` is not set). That version can be behind the latest release.
- The workflow sets no cache for the images.

## Not tested

A failure of a unit test, of the lint, of the format check, of the end-to-end test or of a frontend step: none was provoked on purpose. Only the type error of run #68 was.

The stack is not started in the CI: `docker compose up` is not run there. A failure of the job `docker` was not provoked on purpose.
