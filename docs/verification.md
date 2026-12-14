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

## Not tested

- The quick start from a clone made from GitHub.
- The cases listed in "Not tested" of [api.md](api.md).
- A failure of a unit test, of the lint, of the format check, of the end-to-end test or of a frontend step in the CI ([ci.md](ci.md)).
- The frontend has no automated test ([testing.md](testing.md)).
