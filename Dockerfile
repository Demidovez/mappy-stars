# syntax=docker/dockerfile:1
# Consolidated monolith: Next.js (frontend + API route handlers + in-process
# star-map renderer). node:20-bookworm-slim so canvas/@resvg native prebuilds
# (glibc) install cleanly.

FROM node:20-bookworm-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential python3 pkg-config \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:20-bookworm-slim AS builder
WORKDIR /app

# NEXT_PUBLIC_* vars are baked in at build time — declare ARGs so Dokploy build args reach `next build`.
ARG NEXT_PUBLIC_API_URL=
ARG NEXT_PUBLIC_UMAMI_HOST=https://analytics.shoomit.com
ARG NEXT_PUBLIC_UMAMI_WEBSITE_ID=
ARG NEXT_PUBLIC_SENTRY_DSN=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_UMAMI_HOST=$NEXT_PUBLIC_UMAMI_HOST
ENV NEXT_PUBLIC_UMAMI_WEBSITE_ID=$NEXT_PUBLIC_UMAMI_WEBSITE_ID
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-bookworm-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends \
    libcairo2 libpango-1.0-0 libpangocairo-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/changelog.json ./changelog.json
# Star-map runtime assets (D3 libs, compiled engine, 43 MB astronomy data) and
# native packages the tracer may miss. (outputFileTracingIncludes already pulls
# most in; these COPYs are belt-and-suspenders.)
COPY --from=builder /app/star-map-assets ./star-map-assets
COPY --from=builder /app/node_modules/canvas ./node_modules/canvas
COPY --from=builder /app/node_modules/@resvg ./node_modules/@resvg

USER node
EXPOSE 3000
CMD ["node", "server.js"]
