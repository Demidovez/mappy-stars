# syntax=docker/dockerfile:1
# Consolidated monolith: Next.js (frontend + API route handlers + in-process
# star-map renderer). node:22-bookworm-slim so canvas/@resvg native prebuilds
# (glibc) install cleanly.

FROM node:22-bookworm-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential python3 pkg-config \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app

# NEXT_PUBLIC_* vars are baked in at build time — declare ARGs so Dokploy build args reach `next build`.
ARG NEXT_PUBLIC_API_URL=
ARG NEXT_PUBLIC_UMAMI_HOST=https://analytics.shoomit.com
ARG NEXT_PUBLIC_UMAMI_WEBSITE_ID=
ARG NEXT_PUBLIC_SENTRY_DSN=
ARG NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE=
ARG NEXT_PUBLIC_ADMIN_USER_ID=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_UMAMI_HOST=$NEXT_PUBLIC_UMAMI_HOST
ENV NEXT_PUBLIC_UMAMI_WEBSITE_ID=$NEXT_PUBLIC_UMAMI_WEBSITE_ID
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE=$NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE
ENV NEXT_PUBLIC_ADMIN_USER_ID=$NEXT_PUBLIC_ADMIN_USER_ID
ENV NEXT_TELEMETRY_DISABLED=1

# Sentry source-map upload target (org/project are not secret; the auth token is mounted
# as a build secret below so it never lands in an image layer).
ARG SENTRY_ORG=
ARG SENTRY_PROJECT=
ENV SENTRY_ORG=$SENTRY_ORG
ENV SENTRY_PROJECT=$SENTRY_PROJECT

COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Mount SENTRY_AUTH_TOKEN as a build secret exposed only for this step (not persisted in
# any layer). If the secret isn't provided (local builds), the token is unset and
# next.config.ts skips source-map upload gracefully.
RUN --mount=type=secret,id=sentry_auth_token,env=SENTRY_AUTH_TOKEN \
    npm run build

FROM node:22-bookworm-slim AS runner
# fonts-* are required by resvg: the star-map labels (star/constellation/planet
# names, grid values) are baked as <text font-family="sans-serif"> and rasterized
# server-side. node:*-slim ships no fonts, so without these resvg silently drops
# every <text> and exports/thumbnails come back with the map drawn but all labels
# missing. DejaVu/Liberation cover the sans-serif fallback.
RUN apt-get update && apt-get install -y --no-install-recommends \
    libcairo2 libpango-1.0-0 libpangocairo-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 \
    fonts-dejavu-core fonts-liberation fontconfig \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
# Star-map runtime assets (D3 libs, compiled engine, 43 MB astronomy data) and
# native packages the tracer may miss. (outputFileTracingIncludes already pulls
# most in; these COPYs are belt-and-suspenders.)
COPY --from=builder /app/star-map-assets ./star-map-assets
COPY --from=builder /app/node_modules/canvas ./node_modules/canvas
COPY --from=builder /app/node_modules/@resvg ./node_modules/@resvg

USER node
EXPOSE 3000
CMD ["node", "server.js"]
