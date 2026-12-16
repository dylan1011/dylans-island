# syntax=docker/dockerfile:1.7
#
# Dylan's Island: multi-stage image.
#   deps    -> install build tools (esbuild, eslint, test runner)
#   build   -> build dist/ (minified, content-hashed, SRI)
#   test    -> lint + unit tests (docker build --target test .)
#   runtime -> tiny final image: Node + server + dist + api, no npm, non-root, read-only friendly
#
# Public build settings (SITE_URL, SUPABASE_URL, SUPABASE_ANON_KEY, ...) are build args
# because they are baked into the browser bundle. Server secrets (UPSTASH_*, RATE_LIMIT_SALT,
# ALERT_WEBHOOK_URL) are NEVER build args: pass them at runtime with env or an env file.

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
ENV CI=true npm_config_fund=false npm_config_audit=false PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci --ignore-scripts; else npm install --ignore-scripts; fi

FROM deps AS build
ARG SITE_URL=http://localhost:8080
ARG SUPABASE_URL=
ARG SUPABASE_ANON_KEY=
ARG REALTIME_CHANNEL=island
ARG REALTIME_SHARDS=1
ARG REALTIME_MAX_PEERS=24
ARG REALTIME_SEND_MS=250
ARG MONITORING_ENABLED=true
ARG MONITORING_SAMPLE_RATE=0.2
ARG APP_ENV=production
ARG GIT_SHA=dev
ENV SITE_URL=${SITE_URL} SUPABASE_URL=${SUPABASE_URL} SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY} \
    REALTIME_CHANNEL=${REALTIME_CHANNEL} REALTIME_SHARDS=${REALTIME_SHARDS} REALTIME_MAX_PEERS=${REALTIME_MAX_PEERS} \
    REALTIME_SEND_MS=${REALTIME_SEND_MS} MONITORING_ENABLED=${MONITORING_ENABLED} MONITORING_SAMPLE_RATE=${MONITORING_SAMPLE_RATE} \
    APP_ENV=${APP_ENV} GITHUB_SHA=${GIT_SHA}
COPY . .
RUN npm run build && npm run check:budget

FROM build AS test
RUN npm run lint && npm run test:unit

FROM node:${NODE_VERSION}-alpine AS runtime
ARG GIT_SHA=dev
ARG BUILD_DATE=
LABEL org.opencontainers.image.title="dylans-island" \
      org.opencontainers.image.description="Dylan Butelho's portfolio and playable 3D island" \
      org.opencontainers.image.source="https://github.com/dylan1011/dylans-island" \
      org.opencontainers.image.revision="${GIT_SHA}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.licenses="SEE LICENSE IN LICENSE"
# The server uses Node built-ins only, so npm, npx, corepack and yarn are removed:
# smaller image and fewer packages for scanners to flag.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0 RELEASE=${GIT_SHA} APP_ENV=production
# Files are owned by root and only readable by the app user: the process cannot change its own code.
COPY --from=build /app/dist ./dist
COPY --from=build /app/api ./api
COPY --from=build /app/server ./server
COPY --from=build /app/vercel.json /app/package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/readyz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
STOPSIGNAL SIGTERM
CMD ["node", "server/index.mjs"]
