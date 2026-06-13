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
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Same-origin API: client uses relative /api (see getApiBaseUrl).
ENV NEXT_PUBLIC_API_URL=""
ARG NEXT_PUBLIC_APPWRITE_ENDPOINT
ARG NEXT_PUBLIC_APPWRITE_PROJECT_ID
ENV NEXT_PUBLIC_APPWRITE_ENDPOINT=$NEXT_PUBLIC_APPWRITE_ENDPOINT
ENV NEXT_PUBLIC_APPWRITE_PROJECT_ID=$NEXT_PUBLIC_APPWRITE_PROJECT_ID
RUN npm run build

FROM node:20-bookworm-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends \
    libcairo2 libpango-1.0-0 libpangocairo-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV USER_UPLOADS_DIR=/data/user-uploads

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

RUN mkdir -p /data/user-uploads && chown -R node:node /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
