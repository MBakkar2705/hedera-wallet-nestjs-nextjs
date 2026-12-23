# ADR 0005: A multi-stage Docker image for the backend

- Status: Accepted (the run command amended by the note of 2026-10-11, the alternative "Docker Compose" by the note of 2026-12-17, the base image by the note of 2026-12-23)
- Date: 2026-10-09
- Note (2026-10-11): `docker run --init` was tried. The run command is now `docker run --rm --init -p 3000:3000 --env-file backend/.env hedera-wallet`. The Dockerfile is unchanged, and `--init` must be given at each start. Observed by the author: without `--init`, Ctrl+C had no effect after about 30 seconds and `docker stop` took about 10 seconds; with `--init`, Ctrl+C stopped the container in about 2 seconds. In the Nest log, the application is process 1 without `--init` and process 7 with it. The cause was not tested separately. Another way to get the same result (in the image or in the code) was not evaluated. The last item of "Consequences" and the last item of "Not proven" are no longer current.
- Note (2026-11-17): The image was rebuilt with `docker build --pull` after the update of the dependencies (item 31 of `docs/backend-evolutions.md`): 24 steps, exit code 0, and `node -v` in the image gives v22.23.5 (observed by the author). The container, started with real credentials (`docker run --rm --init -p 3000:3000 --env-file backend/.env hedera-wallet`), answers `GET /accounts/:accountId` with HTTP 200 (observed by the author with curl). The first half of the item of "Not proven" about the requests from the host that call Hedera is no longer current; where the database file ends up in the container, and the size of the image, were not examined in this note.
- Note (2026-11-18): Observed by the author (lot Verification, 2026-10-16, container started at 09:38 with real credentials): `GET /accounts/0.0.11035637` answers 200 with a live balance, so the container reaches Hedera; `docker exec … ls -la /app/backend` lists `hedera-wallet.db` (32,768 bytes), `dist`, `node_modules` and `package.json` and no `.env` (that folder only was listed); `docker images` shows `DISK USAGE 770MB` and `CONTENT SIZE 150MB`; after Ctrl+C the exit code is 130 and `docker ps -a --filter ancestor=hedera-wallet` shows no container (`--rm`); that the database goes with it is deduced from the absence of a volume in the command, not inspected. The items of "Not proven" about the requests from the host, the place of the database file and the size of the image are no longer current.
- Note (2026-12-17): The alternative "Docker Compose" is no longer current. [ADR 0026](0026-docker-compose.md) adds `compose.yaml`, which starts the backend and the frontend, and the frontend now has an image (`frontend/Dockerfile`). The first item of "Consequences" (the frontend is not containerized) is not current for that way of running. The `docker run` command of this ADR is still valid. `backend/Dockerfile` gained two lines that create `/data` with the owner `node`, for the volume of Compose. With Compose, the database file is in the named volume `wallet-data`, and it survives `docker compose down` (observed on 2026-12-16): the item of "Consequences" about the database that disappears with the container is not current in that case. `compose.yaml` sets `init: true`, as the note of 2026-10-11 does for `docker run`.
- Note (2026-12-23): The base image is pinned by digest since part 12b (see the note of 2026-12-22 of [ADR 0026](0026-docker-compose.md)), and it is now `node:22.24.0-trixie-slim`, no longer `node:22-bookworm-slim`. The prebuilt binary of sqlite3 6.0.1 needs glibc 2.38 and Debian 12 has glibc 2.36: with sqlite3 6.0.1 the backend stopped at its start on the bookworm image (observed by the owner of the repository on 2026-12-23). The first item of "Decision", which names `node:22-bookworm-slim`, is no longer current. The multi-stage build and the installation of pnpm with Corepack are unchanged. The details are in [ci.md](../ci.md) and [known-vulnerabilities.md](../known-vulnerabilities.md).

## Context

The backend needs Node.js, pnpm, a compilation step for TypeScript, and the native addon of `sqlite3`. Running it on another machine means installing the same versions of these tools.

The criteria used to choose how to package and run the backend:

- **Reproducibility:** the same result on any machine, without installing Node.js or pnpm.
- **Lockfile fidelity:** the dependencies installed are exactly those of `pnpm-lock.yaml`.
- **Small runtime:** the final image contains only what is needed to run: no compiler, no development dependencies.
- **Security:** no secret in the image, and no process running as root.
- **Simplicity:** one command to build and one to run.

## Decision

The backend has a multi-stage Dockerfile, `backend/Dockerfile`, built from the repository root:

```
docker build -f backend/Dockerfile -t hedera-wallet .
```

How it meets the criteria:

1. **Reproducibility.** The image is based on `node:22-bookworm-slim`, and pnpm is installed with Corepack at the version given by `packageManager`.
2. **Lockfile fidelity.** The dependencies are installed with `pnpm install --frozen-lockfile --filter backend`, which fails if the lockfile and the `package.json` files disagree. The build context is the repository root because the lockfile and the workspace files are there (see ADR 0012).
3. **Small runtime.** The stages are separated: `toolchain` (compiler tools for the native addon), `build` (all dependencies, compiles TypeScript to `dist/`), `prod-deps` (production dependencies only) and `runtime`. The runtime image receives only the production dependencies, `dist/` and `package.json`.
4. **Security.** The runtime runs as the `node` user, with `NODE_ENV=production`. `.dockerignore` excludes every `.env` file, the `*.db` files, `.git`, `frontend` and `docs` from the build context. The Hedera credentials are given when the container starts:

   ```
   docker run --rm -p 3000:3000 --env-file backend/.env hedera-wallet
   ```
5. **Simplicity.** One build command and one run command, both in the README.

## Alternatives considered

- **No container: Node.js and pnpm installed on the machine.** Not replaced, kept as the other way to run the backend (see Setup in the README). Rejected as the only way on the reproducibility criterion: it depends on the versions installed on each machine.
- **A single-stage Dockerfile.** Rejected on the small runtime and security criteria. The final image would contain the development dependencies, the TypeScript compiler and the build tools of the native addon (`python3`, `make`, `g++`).
- **Docker Compose.** Rejected on the simplicity criterion. The backend is the only service: the database is a local file, and the frontend is not in the image. A Compose file would add a file without adding a service.

## Consequences

- The image contains the backend only. The frontend is not containerized.
- The credentials are not in the image, but they are in the environment of the running container, where `docker inspect` shows them to anyone who can use Docker on the machine.
- The database file `hedera-wallet.db` is written inside the container, in the working directory. It disappears with the container, unless a volume is mounted, which is not done here.
- The CORS origin is written in the code (`http://localhost:3001`), so the image allows that origin only (`docs/backend-evolutions.md`, item 9).
- Ctrl+C in the terminal does not stop the container, and `docker stop` is needed (`docs/backend-evolutions.md`, item 15).

## Verification

### Proven

- `backend/Dockerfile` has the stages `base`, `toolchain`, `build`, `prod-deps` and `runtime`, uses `pnpm install --frozen-lockfile --filter backend`, sets `USER node` and `NODE_ENV=production`, and exposes port 3000.
- `.dockerignore` lists `**/.env`, `**/.env.*`, `**/*.db`, `frontend` and `docs`.
- `docker build -f backend/Dockerfile -t hedera-wallet .` succeeded, and the container started with `--env-file backend/.env` and served Swagger (observed by the author, see ADR 0012).
- Ctrl+C did not stop the container, and `docker stop` did (observed by the author).

### Not proven

- Requests from the host to the containerized backend that call Hedera, and where the database file ends up in the container (see ADR 0012).
- The size of the image: it was not measured.
- That `docker run --init` makes Ctrl+C work: not tried.
