# =============================================================
# Frontend Dockerfile — Vite/React — multi-stage build
#   Stage 1 (builder): npm ci + npm run build  → /app/dist
#   Stage 2 (production): nginx:alpine serves the dist
#
# Build context: project root (where package.json lives)
# =============================================================

# ── Stage 1: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency manifests first for better layer caching
COPY frontend/package.json frontend/package-lock.json ./

# Clean install — fails fast if lock file is out of sync
RUN npm ci --frozen-lockfile

# Copy source
COPY frontend/ .

# Produce the optimised production bundle
RUN npm run build

# ── Stage 2: Production (nginx) ───────────────────────────────
FROM nginx:1.27-alpine AS production

# Remove the default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy our custom nginx config (lives next to this Dockerfile)
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

# Copy the compiled React app
COPY --from=builder /app/dist /usr/share/nginx/html

# nginx runs on port 80 inside the container
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD wget -qO- http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
