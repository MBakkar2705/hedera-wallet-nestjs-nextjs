# ADR 0026: Docker Compose to run the backend and the frontend

- Status: Accepted (the points on the CI and on the pinning of the images amended by the notes of 2026-12-22 and 2026-12-23)
- Date: 2026-12-17
- Note (2026-12-22): Lot 12, part 12b changes three statements of this ADR. (1) In "Decision", point 6, and in "Consequences", the last item: the CI now has a third job, `stack`, which creates a throwaway `backend/.env`, starts the stack with `docker compose up -d --build` and checks that the backend and the frontend answer ([ci.md](../ci.md)). The job `docker` is unchanged. (2) In "Consequences", the item "The images are not pinned by digest and no tool updates them": both Dockerfiles now start from `node:22.24.0-bookworm-slim` pinned by digest, their first line `# syntax` is pinned by digest, and `.github/dependabot.yml` has a block `docker` on `/backend` and `/frontend` (weekly). The file takes effect once it is on `main`, and no update of an image has been proposed yet. (3) In "Not proven", the item on the start of the stack in the CI: the job `stack` ran in run #104 (2026-12-21) and succeeded in 2 min 1 s. The build of the images from a clone without `backend/.env` is still not proven, and neither is whether `docker compose build` needs that file for the build alone: the job `stack` creates it before the build.
- Note (2026-12-22): Tested locally on 2026-12-21, with the base image and the syntax line pinned by digest (output reported by the owner of the repository): `docker build` of the backend image took 935.0 s and `docker build` of the frontend image 1914.4 s, both without error. `docker compose up --build` then took 21.7 s with every step cached; the backend was healthy, Next.js 16.4.6 was ready, and the page `http://localhost:3001` displayed correctly. These durations are local and are not comparable with the 1 min 43 s of the job `docker` in the CI (run #93). The difference with the 1040.9 s of the proof above was not explained.
- Note (2026-12-23): Two statements of the first note of 2026-12-22 are no longer current. (1) Both Dockerfiles now start from `node:22.24.0-trixie-slim` pinned by digest, because of sqlite3 6.0.1 (see the note of 2026-12-23 of [ADR 0005](0005-docker-image-for-the-backend.md)). (2) The updates of Dependabot ran: it opened the pull requests #21 and #22 on 2026-12-22, which move `node` to `26.15.0-bookworm-slim`. Their jobs `docker` fail on `RUN corepack enable`, since Corepack is no longer distributed starting with Node.js v25, and both are still open ([ci.md](../ci.md)). With the images on Debian 13, `docker compose` started the backend, which was Healthy in 24.4 s, and the data was kept after `docker compose down` (observed by the owner of the repository on 2026-12-23).

## Context

Facts that can be checked:

- [ADR 0005](0005-docker-image-for-the-backend.md) rejected Docker Compose on the simplicity criterion: the backend was the only service, the database is a local file, and the frontend was not in an image.
- The frontend is Next.js. It reads `NEXT_PUBLIC_API_URL` in `frontend/lib/api.ts`, with `http://localhost:3000` as the default. Next.js writes the `NEXT_PUBLIC_*` variables into the code at build time, so the URL is fixed when the image is built.
- The `.dockerignore` of the repository root excludes `frontend`. It was written for the backend image.
- The backend writes its SQLite database in a file, with the path given by `DATABASE_PATH`.
- The backend reads the Hedera credentials from `backend/.env`, which is not in the repository.
- The application has no authentication, and the private keys are sent in request bodies (`docs/backend-evolutions.md`, item 7).
- Docker 29.6.1 and Docker Compose v5.2.0 are the versions on the development machine.

## Decision

1. `compose.yaml` at the root of the repository starts two services: `backend` and `frontend`. The project name is `hedera-wallet`. The file says in a comment that it is for a local demo on the testnet.
2. **Backend.** It is built from `backend/Dockerfile` with the repository root as context. `env_file` is `backend/.env`. `DATABASE_PATH` is `/data/hedera-wallet.db`, in a named volume `wallet-data` mounted on `/data`. The Dockerfile creates `/data` with the owner `node`, so the volume starts with that owner. The service has `init: true` (see the note of 2026-10-11 in ADR 0005) and a health check that calls `GET /` with `node -e` and `fetch`.
3. **Frontend.** It is built from the new `frontend/Dockerfile`, in four stages: `base`, `build`, `prod-deps` and `runtime`. It runs `next start` in production mode, as the `node` user, on port 3001. `NEXT_PUBLIC_API_URL` is a build argument, `http://localhost:3000` in `compose.yaml`. The service waits for the backend to be healthy (`depends_on` with `service_healthy`) and has no health check of its own.
4. **Ignore files.** The frontend image has its own `frontend/Dockerfile.dockerignore`, which BuildKit reads next to the Dockerfile. The `.dockerignore` of the root stays as it is for the backend.
5. **Ports.** `127.0.0.1:3000` and `127.0.0.1:3001`, so the services are not reachable from other machines.
6. **CI.** A second job, `docker`, builds the two images with `docker build -f …`, not `docker compose build`. It starts nothing ([ci.md](../ci.md)).

## Alternatives considered

- **Two commands in two terminals, no Compose.** Not replaced as a way to develop. Rejected as the only way to run the whole application, because it starts the two applications by hand and gives the frontend no image.
- **Compose with the development servers.** Rejected for this lot: its aim is to run the application as an image. The frontend is started in production mode.
- **One `.dockerignore` for both images.** Rejected: the root file excludes `frontend`, which the frontend image needs.
- **A folder of the host mounted in place of the named volume.** Not tried. A named volume was chosen.
- **A health check on the frontend.** Not added: `Up` is enough for a page server, and the backend is the one the frontend waits for.
- **`docker compose build` in the CI.** Not used, to avoid a dependency on `backend/.env`, which is absent from the repository. Whether Compose requires it for the build alone was not tested.

## Consequences

- `backend/.env` must exist before `docker compose up`.
- The credentials are in the environment of the backend container (see ADR 0005).
- The database survives `docker compose down` and goes with `docker compose down -v`.
- Changing the API URL means building the frontend image again.
- The images are not pinned by digest and no tool updates them. This is recorded as an open item.
- The CI builds the images and does not start the stack. A job that starts it is recorded as an open item.

## Verification

### Proven

Observed on 2026-12-16 and 2026-12-17.

- `docker compose build`: both images, exit code 0, 1040.9 s with no cache.
- `docker compose up`: the backend is `healthy`, the frontend is ready in 1459 ms, the ports are on `127.0.0.1`.
- `/data/hedera-wallet.db` exists in the container, owned by `node`. `GET /` answers 200, with `Access-Control-Allow-Origin: http://localhost:3001`. The header `X-Powered-By: Express` is still there (item 38).
- The pages display in production mode, with the CSP header and an empty console.
- Persistence: a token created in the application is still listed after `down` and `up -d`, and the list is empty after `down -v` and `up -d`.
- With the production frontend: creation of an account, of a token and of a topic; HBAR transfer; publication and reading of a message; association and transfer of a token. The transfers, the topic and the message were read back on the mirror node.
- `NEXT_PUBLIC_API_URL`: an image built with `http://localhost:3999` has `connect-src 'self' http://localhost:3999` in its CSP header and the value in three files of `.next/static/chunks`, and no `localhost:3000` there.
- In a private window of Edge, with an account active, Local storage, Session storage, Cookies and IndexedDB of `http://localhost:3001` were empty.
- CI run #93: the job `docker` succeeded in 1 min 43 s.

### Not proven

- Ctrl+C on an attached `docker compose up` took about 18 s once and about 2 s on another run. The cause is not established.
- A call from the page to a backend on another URL: only the content of the build was checked.
- The start of the stack in the CI, and the build of the images from a clone without `backend/.env`.
- The size of the images.
