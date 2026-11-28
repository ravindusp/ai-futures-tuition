# Used for the "Move it to your own server (Coolify)" tip. Vercel doesn't use this.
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
HEALTHCHECK CMD wget -qO- http://localhost:3000/api/health || exit 1
CMD ["sh", "-c", "npx tsx scripts/db-setup.ts && node server.js"]
