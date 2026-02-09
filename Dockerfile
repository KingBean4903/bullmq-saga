# ---------- Base ----------
FROM node:24-alpine AS base

# Enable pnpm via corepack
RUN corepack enable

WORKDIR /app

# ---------- Dependencies ----------
FROM base AS deps

# Only copy lockfiles & manifests for better caching
COPY package.json pnpm-lock.yaml ./

# Install dependencies (no node_modules bloating later)
RUN pnpm install --frozen-lockfile

# ---------- Build ----------
FROM base AS build

COPY . .
COPY --from=deps /app/node_modules ./node_modules

RUN pnpm build

# ---------- Runtime ----------
FROM node:24-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

# Enable pnpm (optional at runtime, but harmless)
RUN corepack enable

# Copy only what we need
COPY package.json pnpm-lock.yaml ./
COPY --from=build /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules

# Optional: drop root privileges
USER node

CMD ["node", "dist/main.js"]

