# ADR 0025: Jest and React Testing Library for the frontend tests

- Status: Accepted
- Date: 2026-12-15
- Note (2026-12-15): The lot was merged by pull request #15 (merge commit `3259444`). The step `Frontend tests` ran on GitHub in runs #87, #88 and #89 and succeeded each time. In run #89 it took 13 s, with Node v22.23.5 ([ci.md](../ci.md), observed by the author in screenshots and by the assistant on the pages of the runs, 2026-12-15). So the first item of "Not proven" is now observed. The second item stays: a failing frontend test turning the CI red was not provoked.

## Context

Facts that can be checked:

- Before this lot the frontend had no automated test. Its CI steps were the lint, the format check and the build ([ci.md](../ci.md), run #83 of 2026-12-14).
- The frontend is Next.js 16.4.6 with React 19.3.0. Its four pages keep their state in React and call the functions of `frontend/lib/`, which call the backend with `fetch`.
- The frontend handles private keys, and ADR 0009 and ADR 0010 say that they stay in page memory. No test checked it.
- The backend tests use Jest 30 ([ADR 0003](0003-jest-for-backend-tests.md)).
- The guide "How to set up Jest with Next.js" (nextjs.org, field `lastUpdated: 2026-08-25`, read by the assistant on 2026-12-15) describes Jest with React Testing Library and the `next/jest` helper. Its page on testing lists four tools: Cypress, Playwright, Vitest and Jest.
- Vitest 5.0 was published on 2026-09-03. Its migration guide says that it requires Vite 6.4.0 or later and Node.js 22.12.0 or later (vitest.dev, read by the assistant on 2026-12-15).
- jsdom 31.0.1 declares `"engines": { "node": "^22.22.2 || ^24.15.0 || >=26.0.0" }` in its `package.json` (read by the assistant on 2026-12-15).
- Node v22.23.4 is the version on the machine of the author (`node -v`, 2026-12-15) and the one that `setup-node` used in run #71 of the CI. The Dockerfile of the backend uses `node:22-bookworm-slim`. So the Node version does not rule out Vitest.
- The CI uses no secret ([ci.md](../ci.md)), so the tests must run without the backend, the network and any key.

## Decision

1. The frontend tests are written with Jest 30 and React Testing Library, with `@testing-library/user-event` and `@testing-library/jest-dom`. The configuration is `frontend/jest.config.mjs`, which uses `next/jest`, and the setup file is `frontend/jest.setup.ts`. The specs are the `*.spec.ts` and `*.spec.tsx` files next to the code, as in the backend.
2. The default environment is jsdom. A spec that does not need the DOM says so with `/** @jest-environment node */`: `lib/account-key.spec.ts` and `proxy.spec.ts`.
3. Each spec tests one layer:
   - The specs of `frontend/lib/` replace `fetch` and check the URL, the method, the body and the errors.
   - The specs of the pages replace the functions of `lib/` with mocks and keep the real constants (the patterns of the account, token and topic IDs). They render the page and act on it as a user does, by role, label and text. The check of the private key (`checkPrivateKey`) is replaced in the page specs and tested on its own, with the real SDK.
   - The components are rendered as they are, not replaced.
   - No test uses a snapshot.
4. `pnpm --filter frontend test` runs the tests and `pnpm --filter frontend test:cov` adds a coverage report, with the `v8` provider. The report covers `lib/`, `components/`, the `page.tsx` files and `proxy.ts`. No minimum is required.
5. The timeout of a test is 15 seconds (`testTimeout`), more than the default of 5 seconds. The page specs type in forms and run slower when all the suites run together.
6. A helper, `watchLeaks` in `frontend/lib/test-utils.tsx`, lets the page specs check that a private key typed in a page is not in `localStorage`, `sessionStorage`, the cookies, the URL or the calls to `console`. The helper has a spec of its own that makes each kind of leak happen.
7. The CI runs `pnpm --filter frontend test` in a step "Frontend tests", after the format check and before the build. The author asked for this change in `.github/workflows/ci.yml` explicitly, naming the file.

## Alternatives considered

- **Vitest 5.** Not chosen. The Node version is not the reason (see Context). The repository would have two test runners with two mock APIs (`jest.fn` and `vi.fn`), and Vitest needs Vite 6.4 or later as well. Next.js documents Vitest too. Not tried.
- **Playwright or Cypress in a real browser.** Not part of this lot. They check what jsdom cannot: the layout, the CSS, the headers of a real response and the browser build of the SDK. They need the application running, and the backend or a fake API behind it. Not tried, and still possible later.
- **Mocking `fetch` in the page specs too.** Not chosen. The specs of `lib/` already check the calls, so a page spec that replaces the functions of `lib/` tests the page only.

## Consequences

- The tests run in about one minute without the backend, the network or a key (see Verification).
- jsdom is not a browser. It has no layout engine, so the contrast of the colours (item 36) and the aspect of a page are not checked.
- A page spec replaces `lib/`, so no test compares what the frontend sends with what the backend accepts. Only the two sides of that contract are tested, each on its own.
- Three files have no test and show 0 % in the coverage report: `app/page.tsx`, `components/AppHeader.tsx` and `components/BrandMark.tsx`. `app/layout.tsx` is not in the report, because the configuration lists only the `page.tsx` files of `app/`.
- The folder `frontend/coverage/` is generated by `test:cov`. Git ignores it, and the lint of the frontend ignores it too.
- The test code depends on the Jest API. Changing the tool later means rewriting the mocks.

## Verification

### Proven

- `pnpm --filter frontend test` ran 20 suites and 346 tests, all passed, in 53.0 s (observed by the author, 2026-12-15, Node v22.23.4, pnpm 10.11.0).
- `pnpm --filter frontend test:cov` gave 92.39 % of statements, 96.93 % of branches, 96 % of functions and 92.39 % of lines for the files of the report. All the files have 100 % of lines, except the three that have no test (see Consequences). Three files have branches that are not covered: `app/tokens/page.tsx` (95.5 % of branches), `app/transfer/page.tsx` (94.44 %) and `lib/api.ts` (95 %) (observed by the author, 2026-12-15).
- The lint, the format check and the build of the frontend pass, with the same six routes and the proxy as before the tests (observed by the author, 2026-12-15).
- The test "removes the previous result for an invalid account ID" failed before the fix of item 35 (44 tests passed, 1 failed, the previous card was still in the page) and passed after it (observed by the author, 2026-12-15).
- `frontend/lib/test-utils.spec.tsx` (15 tests) shows that `watchLeaks` detects a secret in `localStorage`, in `sessionStorage`, in a cookie, in the URL, in each of the five `console` methods that it watches and in an object given to `console`, and that it restores `console` (observed by the author, 2026-12-15).
- `frontend/proxy.spec.ts` (16 tests) checks the directives of the Content Security Policy, the nonce of each request and the policy in development and in production mode (observed by the author, 2026-12-15).
- The specs run on Node v22.23.4 and do not need Node 24.

### Not proven

- The step "Frontend tests" in the CI: the workflow was changed on the branch and no run has been seen yet.
- That a failing frontend test turns the CI red: none was provoked on purpose.
- That the tests for the private key fail on a real leak in a page. Only the helper is shown to detect each kind of leak. No page was changed to leak a key.
- The browser build of the SDK: Jest loads the Node build. The page specs replace `checkPrivateKey`, and the function is tested on its own, with the Node build.
- The cause of the one timeout seen in a full run (a test of the topics page, with the timeout of 5 seconds, not seen in the two runs after it): it was not found.
- Vitest: it was not tried.
- The layout and the CSS of the pages, and the other browsers: no test covers them.
