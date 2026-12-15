# Continuous integration

One GitHub Actions workflow, [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), runs the checks of the repository on every push and every pull request ([ADR 0006](adr/0006-github-actions-continuous-integration.md)). A status badge at the top of the [README](../README.md) shows the result on `main`.

## How it runs

- **Triggers:** `push` and `pull_request`.
- **Permissions:** `contents: read` only. The workflow uses no secret.
- **Concurrency:** a new run on the same branch cancels the previous run that is still in progress.
- **Job:** one job, `test`, on `ubuntu-latest`.

## The steps

The job checks out the repository, sets up pnpm at the version given by `packageManager`, sets up Node.js 22 with the pnpm cache, and runs `pnpm install --frozen-lockfile`. Then it runs nine checks, in this order:

1. The backend: unit tests, lint, format check, end-to-end test, build.
2. The frontend: lint, format check, tests, build.

The commands are in [testing.md](testing.md), and `ci.yml` is the reference. A failed step stops the job: the steps after it do not run.

## Runs

| Run | What | Result | Observed |
|---|---|---|---|
| #83 | Run of 2026-12-14, started by the push of the merge commit `2e1caa3` on `main` (the merge of pull request #13). | Success. 1 min 5 s in all. | 2026-12-14, in the list of runs of the tab "Actions". |
| #77 | Run of 2026-11-19, started by the push of the merge commit `eefbd54` on `main` (the merge of pull request #12). | Success. 53 s in all, 49 s for the job `test`. One warning: GitHub says that Node.js 20 is deprecated and that the actions that target it are forced to run on Node.js 24. | 2026-12-14, on the page of the run. |
| #71 | The merge of pull request #10 on `main`. | Success. 1 min 7 s for the job. The runner was Ubuntu 26.04.1 LTS and `setup-node` used Node v22.23.4, found in the cache of the runner. Two annotations: the warning about Node.js 20, and a notice about the label `ubuntu-latest`. | 2026-11-17, in ADR 0006. |
| #68 | The branch `scratch/ci-red-type`, commit `911e0de`, with a type error on purpose. | Failure in 54 s. The backend tests, lint, format check and end-to-end test passed. `Backend build` failed with `error TS2322` and exit code 1. The three frontend steps did not run. | 2026-10-16, in ADR 0006. |

## Limits

- The CI does not build the Docker image and does not deploy. It runs `pnpm test` and `pnpm --filter frontend test`, not the `test:cov` commands.
- `setup-node` uses the Node.js version found in the cache of the runner (`check-latest` is not set). That version can be behind the latest release.

## Not tested

A failure of a unit test, of the lint, of the format check, of the end-to-end test or of a frontend step: none was provoked on purpose. Only the type error of run #68 was.

The step `Frontend tests` has not run on GitHub yet. The workflow was changed on the branch `feature/frontend-tests`, and no run of it has been seen.
