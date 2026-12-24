# Known vulnerabilities

This page records the open Dependabot alerts of the repository, how each one was judged and what was decided. It is a living page: every figure has its date and its source, and the page is read again when one of the events of the section "Review" occurs. The first record of the alerts, made on 2026-12-21, is in [ci.md](ci.md).

## Scope and sources

- **Scope.** The npm packages of the pnpm workspace (root, `backend` and `frontend`), as resolved in `pnpm-lock.yaml`, and the base image of the two Docker images. The alerts of code scanning (CodeQL) are in [ci.md](ci.md).
- **Sources.** The page "Dependabot alerts" of GitHub, read on screenshots, and `pnpm audit` 10.11.0, run on 2026-12-23 on a copy of the lockfile of the commit `d61fc5f` (branch `fix/dependency-alerts`).
- **To measure again.** From the root of the repository: `pnpm audit` for all the packages and `pnpm audit --prod` for the packages of the production graph. The advisories database changes over time, so a figure is valid for its date only.
- **Counting.** GitHub counts alerts and `pnpm audit` lists advisories. On `main` (commit `7a955d8`, 2026-12-23) both gave 55, with the same count for each package. On `d61fc5f` the summary line of `pnpm audit` says 34, because it counts each installed version separately: `glob` and `minimatch` each have two installed versions, and each version is touched by two advisories. The 30 used on this page are distinct advisories.

## How an alert is judged

Three questions, in this order:

1. **Is there a fixed version that can be installed?** A fix can be blocked by the range that a parent package accepts, by an exact pin, or by a major version that the parent does not support.
2. **Where does the package run?** In the production graph (`pnpm audit --prod`), at install or build time, or only in the tests. The calls in the source of the project are searched with `git grep`.
3. **What does the advisory describe?** The function or the file format concerned, and whether this project reaches it.

A fix is applied only after a measure and a test: the audit before and after, the test suites, and, for a change that runs at run time, a real run against the testnet. An alert without an installable fix is accepted and written in the register below, with the event that triggers a new look.

## Balance

| Date | Open alerts | Source |
|---|---|---|
| 2026-12-21 | 58 (2 critical, 34 high, 16 moderate, 6 low), on 12 packages | Message of a push; see [ci.md](ci.md) |
| 2026-12-23, about 09:25 | 55 open and 3 closed (`zod`, `minimatch` and `@babel/core`, all "Fixed"), after the merge of the Dependabot pull requests #23 to #28 | Page of the alerts of GitHub, on screenshots |
| 2026-12-23, commit `d61fc5f`, before its merge | 30 distinct advisories: 0 critical, 24 high, 5 moderate, 1 low. 28 of them are in the production graph | `pnpm audit` and `pnpm audit --prod`, on a copy of the lockfile |
| 2026-12-23, about 20:24 | 30 open and 37 closed, after the merge of pull request #29 | Page of the alerts of GitHub, on screenshots |
| 2026-12-24, 11:04 | 30 open and 37 closed | Page of the alerts of GitHub, on a screenshot |

After the merge of the branch `fix/dependency-alerts`, GitHub counts 30 open alerts, the number of the advisories of the register below; the alerts were not compared one by one with it. The 37 closed alerts are 9 more than the 3 closed before the merge and the 25 fixed by the branch; these 9 were not looked at.

### Fixed by the branch (25 alerts)

| Package | Alerts | Change | Version in the lockfile |
|---|---|---|---|
| `protobufjs` | 13 | Override `protobufjs@8.0.0` to `8.8.1` (`@hashgraph/sdk` pins 8.0.0) | 8.8.1 |
| `@grpc/grpc-js` | 4 | Override `@grpc/grpc-js@1.12.6` to `1.13.6` (`@hashgraph/sdk` pins 1.12.6) | 1.13.6 |
| `cross-spawn` | 3, one of them critical | `pnpm update cross-spawn --recursive` | 7.1.2 (was 7.0.6) |
| `tar` | 3, one of them critical | `sqlite3` `^5.1.7` to `^6.0.1`, which asks for `tar` 7 | 7.5.24 (was 6.2.1) |
| `@tootallnate/once` | 1 | Leaves the lockfile with `sqlite3` 6 | none |
| `terser` | 1 | `pnpm update terser` | 5.51.4 (was 5.51.2) |

The two critical alerts that were open on 2026-12-21 (`cross-spawn` and `tar`) are among them.

### A change that the new `sqlite3` forced

**Observed.** The prebuilt binary of `sqlite3` 6.0.1 asks for the symbol version `GLIBC_2.38` (read with `objdump` on 2026-12-23). The image `node:22.24.0-bookworm-slim` is based on Debian 12, whose package `glibc` is at 2.36 (Debian security tracker, read on 2026-12-23). The first run of the images, on 2026-12-23, failed: the backend stopped at start with `ERR_DLOPEN_FAILED` ("version `GLIBC_2.38` not found"), and TypeORM reported it as "SQLite package has not been found installed". The tests that run on Windows and on the GitHub runner do not use the `glibc` of the image, so they do not show it.

Both Dockerfiles now start from `node:22.24.0-trixie-slim`, pinned by digest (`sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298`; last update of the tag on 2026-12-19 according to the Docker Hub API, and accepted by `docker compose build` on 2026-12-23). Debian 13 has `glibc` 2.41 (Debian security tracker).

### Tests of the change

All on 2026-12-23.

- **Observed, on a Windows 11 machine.** Backend: `pnpm test` (10 suites, 84 tests), lint, format check, `test:e2e` (10 tests) and build. Frontend: lint, format check, 20 suites and 346 tests, and `next build`. Everything passed.
- **Observed, offline, in a scratch copy.** The serialized bytes of four transaction types (HBAR transfer, topic creation, token creation and account creation), with a fixed transaction id and a throwaway key, are identical between the previous versions (`protobufjs` 8.0.1 and `@grpc/grpc-js` 1.12.6) and the new ones, and `fromBytes` reads them back.
- **Observed, with the Docker images.** Both images were built with the new base image (1382 s) and the stack started: the backend was healthy 24.4 s after the start.
- **Observed, on the testnet, through the application in Docker.** An account was created with 10 HBAR, a topic was created with the memo "Test lot 12 - dependency alerts", and one message was published to it (sequence number 1). The three were read back on the mirror node of the testnet. After `docker compose down` (without `-v`) and a new start, the message was still listed by the page.

## Register of the remaining risks

30 distinct advisories on 2026-12-23 (commit `d61fc5f`). 28 are in the production graph. The two that are only in the tests are one `glob` advisory and the `parse5` advisory. None is dismissed on GitHub on this date.

### `tar` (22 advisories: 21 high and 1 moderate)

- **Path.** `backend` > `sqlite3` > `tar` 7.5.24, in the production graph.
- **Fix.** `tar` 8.0.0 or later (8.0.2 for one advisory). It cannot be installed: `sqlite3` 6.0.1, the last version of its package, asks for `tar` `^7.5.10`, and `node-gyp` 12.4.0 asks for `^7.5.4` (manifests read on 2026-12-23).
- **Observed.** In a scratch copy, an override to `tar` 8 lowered the audit from 48 to 26 advisories but broke two calls. The synchronous `tar.extract` of `sqlite3` (`deps/extract.js`) returns a promise with `tar` 8, so the clean-up of the file `VERSION` runs too early. The streaming `tar.extract` of `node-gyp` fails with "extract needs input or file". The prebuilt route of `sqlite3` worked with `tar` 8; the compile from source was not run to its end.
- **From the code.** The source of the project does not import `tar` (0 occurrences in `backend/src` and in the code of the frontend). The package is in the image because `sqlite3` is a production dependency, but the application does not call it. The advisories concern the unpacking of crafted archives (titles in `pnpm audit`).
- **Not established.** Whether the install of `sqlite3` can be made to unpack an archive that an attacker controls.
- **Decision.** Accepted, with no override.
- **Review when.** A new release of `sqlite3` or `node-gyp`, or the replacement of `sqlite3`.

### `image-size` (2 high)

- **Path.** `backend` > `@hashgraph/sdk` > `@hashgraph/cryptography` > `react-native-get-random-values` > `react-native` > `@react-native/community-cli-plugin` > `metro` > `image-size` 1.2.1, in the production graph.
- **Fix.** `image-size` 2.0.3 or later, a major version above the one resolved. An override was not tested.
- **Advisories.** Denial of service through the parsers of ICNS, JXL and HEIF files.
- **From the code.** The project does not import `image-size` (0 occurrences). It belongs to the tooling of React Native that the SDK pulls in.
- **Not established.** Whether the SDK calls it at run time in the backend.
- **Decision.** Accepted for now. An override to a 2.x version is a separate decision.
- **Review when.** A new release of `@hashgraph/sdk`, or a migration to its successor (see "Not done" below).

### `minimatch` (2 moderate) and `glob` (2 moderate)

- **Paths.** In the production graph: `backend` > `typeorm` > `glob` 10.5.0 > `minimatch` 9.0.9. In the development tools: `@nestjs/cli` > `glob` 13.0.6 > `minimatch` 10.2.6, `jest` > `@jest/core` > `@jest/transform` > `babel-plugin-istanbul` > `test-exclude` > `glob` 10.5.0 > `minimatch` 9.0.9 (the same versions as above), and `jest` > `@jest/core` > `@jest/reporters` > `glob` 13.0.7.
- **Fix.** `glob` 13.0.7 or 14.0.6 (one advisory each) and `minimatch` 11.0.8 or 11.0.1. Blocked by the parents, in the manifests read on 2026-12-23: `@nestjs/cli` 11.0.24 pins `glob` 13.0.6 exactly, `test-exclude` 7.0.2 asks for `glob` `^10.4.1`, `@jest/reporters` 30.5.2 (the latest) asks for `glob` `^13.0.6` where the fix needs 14.0.6, `glob` 13.0.6 asks for `minimatch` `^10.2.2` and `glob` 10.5.0 for `minimatch` `^9.0.4`. The range of `glob` that `typeorm` asks for was not read.
- **From the code.** The project does not import `glob` or `minimatch` (0 occurrences). TypeORM is configured with `autoLoadEntities: true` in `backend/src/app.module.ts`, and no glob pattern was seen in the files read; the search was not exhaustive.
- **Decision.** Accepted.
- **Review when.** A new release of `typeorm`, `@nestjs/cli` or `jest`.

### `parse5` (1 high, tests only)

- **Path.** `frontend` > `jest-environment-jsdom` > `@types/jsdom` > `parse5` 7.3.0. It is not in the production graph, so not in the runtime images, which copy the production dependencies.
- **Fix.** `parse5` 8.1.1 or later. `@types/jsdom` 21.1.7 asks for `^7.0.0`.
- **Not tested.** Whether a newer `@types/jsdom` works with `jest-environment-jsdom`.
- **Decision.** Accepted.
- **Review when.** A new release of `jest-environment-jsdom`.

### `elliptic` (1 low)

- **Path.** `backend` > `@hashgraph/sdk` > `@ethersproject/abi` > ... > `@ethersproject/signing-key` > `elliptic` 6.6.1, in the production graph.
- **Fix.** None: the advisory lists no patched version (`pnpm audit`, 2026-12-23).
- **Advisory.** A cryptographic primitive with a risky implementation.
- **From the code.** The project does not import `elliptic` (0 occurrences).
- **Not established.** Whether the SDK calls it at run time in the backend.
- **Decision.** Accepted.
- **Review when.** A patched release of `elliptic`, or a change of SDK.

### `sqlite3` is not maintained (no alert)

- **Observed.** The repository `TryGhost/node-sqlite3` is marked as unmaintained and was archived, read-only, on 2026-07-01 (its page, copy read on 2026-11-21). Version 6.0.1 is the last one. No fix will be published for it or for its dependency `tar`.
- **Decision.** Kept for now. Its replacement is a separate step that is not decided.
- **Review when.** An alert on `sqlite3` itself, or the choice of a replacement.

### Not done

`@hiero-ledger/sdk` 2.91.0 (2026-11-09), from the same repository as `@hashgraph/sdk`, depends on `protobufjs` 8.6.6 and `@grpc/grpc-js` 1.13.6. Moving to it would touch about 16 code files, the two `package.json`, the CI and about 15 documents. Its README says nothing about a rename or a migration. It was not done and is not decided.

## Red runs of Dependabot

The runs "Dependabot Updates" named "npm_and_yarn in /. for <package>" are the security updates of Dependabot. They fail when no installable version without the vulnerability exists. **Observed** on 2026-12-21: for `image-size` and `minimatch`, the page of Dependabot says so. The run #48 of 2026-12-23 (for `minimatch`, 09:21, 2 min 36 s) failed too; its page was not read. These runs start again after each push to `main`. The runs #49 and #50 of 2026-12-23 (version updates of `node`, about 20:20 UTC, 43 s and 45 s) succeeded (list of runs, read on 2026-12-24). No run of a security update started after the merge of pull request #29 was read.

**Not yet observed.** After the merge of the branch, the runs for the fixed packages should stop, and those for `tar`, `minimatch`, `glob`, `image-size` and `parse5` should stay red until a release of a parent package allows a fix.

## Review

- **Every week.** The version updates and the security updates of Dependabot ([`dependabot.yml`](../.github/dependabot.yml): weekly, 3 open pull requests per block, a cooldown of 7 days).
- **On an event.** A new release of `node-gyp`, `typeorm`, `@nestjs/cli`, `jest`, `jest-environment-jsdom` or `@hashgraph/sdk`, or a new alert of critical severity. The three questions of "How an alert is judged" are asked again, and the date and the counts of this page are updated.
- **On GitHub.** No alert is dismissed on 2026-12-23. When an accepted alert is dismissed (reason "risk is tolerable" or "not used"), its comment links to this page. That is not decided yet.

## Limits

- The 30 alerts open on GitHub after the merge of the branch were not compared one by one with the register. On 2026-12-21 GitHub counted 3 alerts for `glob` where `pnpm audit` counted 2 on the lockfile of that date, and none was closed since. The difference is not explained.
- Of the 11 routes, 4 were run on the testnet with the new versions: account creation, topic creation, publication of a message and the read of the messages. The routes for tokens, HBAR transfers and the read of a balance or a key were not run.
- A database file created with `sqlite3` 5 and read with `sqlite3` 6 was not tested. The persistence test used a file written by 6.0.1.
- After `pnpm update`, the lockfile contains `@types/node` 26.6.12 and 26.6.6, next to 20.19.43. They are types only, and the frontend declares `^20`. Their origin was seen in the internals of React Native pulled by the SDK; it was not followed further.
- `node-gyp` was not run from end to end with `tar` 8: only the patterns of its calls were tested.
- After the build of 2026-12-23, the first `docker compose up -d` started a complete rebuild with a new BuildKit builder although the images existed. The later runs of `up -d` started the containers directly. The cause was not found.
