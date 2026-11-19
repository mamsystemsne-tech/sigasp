FROM node:22-trixie-slim AS deps
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
RUN npm ci --workspace @sigasp/api --include-workspace-root=false --omit=dev

FROM gcr.io/distroless/nodejs22-debian13:nonroot@sha256:39c66687298417dbf3ff2fb8b6012c20554494e16414ef7afd07b9abbb45b501 AS base-runtime
ENV NODE_ENV=production
WORKDIR /workspace
COPY --from=deps /workspace/node_modules ./node_modules
COPY package.json ./package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/api/knexfile.js ./apps/api/knexfile.js
COPY apps/api/scripts ./apps/api/scripts
COPY apps/api/src ./apps/api/src

FROM base-runtime AS migrate
WORKDIR /workspace/apps/api
CMD ["../../node_modules/knex/bin/cli.js","migrate:latest"]

FROM base-runtime AS runtime
ENV PORT=3000
EXPOSE 3000
CMD ["apps/api/src/main.js"]
