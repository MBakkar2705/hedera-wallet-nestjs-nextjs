# syntax=docker/dockerfile:1.29.0@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# Build from the repository root, because the lockfile and the workspace
# files are there:
#   docker build -f frontend/Dockerfile -t hedera-wallet-frontend .
#
# Node 22 LTS (same as the backend image); the pnpm version comes from
# "packageManager" in the root package.json via corepack.
# The base image and the Dockerfile syntax are pinned by tag and digest. To
# update one, change the tag and the digest together.
# Debian 13 (trixie), same base as the backend image (see backend/Dockerfile).
FROM node:22.24.0-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298 AS base
ENV PNPM_HOME=/pnpm \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY frontend/package.json ./frontend/

# Full install of the frontend (dev deps included), then the Next.js build
FROM base AS build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter frontend
COPY frontend ./frontend
# Next.js writes NEXT_PUBLIC_ variables into the JavaScript at build time.
# The address is the one the browser uses to reach the backend, not a
# service name of the Docker network.
ARG NEXT_PUBLIC_API_URL=http://localhost:3000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN pnpm --filter frontend build

# Production-only dependencies of the frontend
FROM base AS prod-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile --filter frontend

# Runtime image
FROM node:22.24.0-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298 AS runtime
ENV NODE_ENV=production
WORKDIR /app/frontend
# pnpm stores the packages in /app/node_modules/.pnpm and links them from
# frontend/node_modules: both folders are needed, at the same relative place.
COPY --from=prod-deps --chown=node:node /app/node_modules /app/node_modules
COPY --from=prod-deps --chown=node:node /app/frontend/node_modules ./node_modules
COPY --from=build --chown=node:node /app/frontend/.next ./.next
COPY --from=build --chown=node:node /app/frontend/public ./public
COPY --from=build --chown=node:node /app/frontend/package.json /app/frontend/next.config.ts ./
# Next.js may write its cache next to the build output
RUN chown node:node /app/frontend
USER node
EXPOSE 3001
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3001", "-H", "0.0.0.0"]
