# Production image (used by the AI Futures Lab hosting on Coolify).
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
# Migrations + seed run at startup so the DB can be attached at runtime
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY drizzle ./drizzle
COPY drizzle.config.ts package.json tsconfig.json ./
COPY db ./db
COPY lib ./lib
COPY seed ./seed
COPY scripts ./scripts
EXPOSE 3000
HEALTHCHECK --start-period=30s --interval=5s --timeout=5s --retries=12 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
CMD ["sh", "-c", "npx tsx scripts/db-setup.ts && node server.js"]
