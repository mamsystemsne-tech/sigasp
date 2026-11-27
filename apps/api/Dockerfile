FROM node:22-trixie-slim AS deps
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
RUN npm ci --workspace @sigasp/api --include-workspace-root=false --omit=dev

FROM gcr.io/distroless/nodejs22-debian13:nonroot@sha256:c73ddeb03e1dc2d579aa111c83d6699c6b8b487e35c0c631d4a3a20229fc25ee AS base-runtime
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
