FROM node:22-trixie-slim AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN npm ci --workspace @sigasp/web --include-workspace-root=false --omit=dev
COPY apps/web ./apps/web
ARG NEXT_PUBLIC_SIGASP_API_URL=http://localhost:3000/api/v1
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_SIGASP_API_URL=${NEXT_PUBLIC_SIGASP_API_URL}
RUN npm run build --workspace @sigasp/web

FROM gcr.io/distroless/nodejs22-debian13:nonroot@sha256:c73ddeb03e1dc2d579aa111c83d6699c6b8b487e35c0c631d4a3a20229fc25ee
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /workspace
COPY --from=build --chown=65532:65532 /workspace/apps/web/.next/standalone ./
COPY --from=build --chown=65532:65532 /workspace/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=65532:65532 /workspace/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["apps/web/server.js"]
