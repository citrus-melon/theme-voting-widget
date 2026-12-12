FROM node:24-alpine AS build

WORKDIR /workspace

RUN corepack enable && corepack prepare pnpm@10.28.2 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/client/package.json ./apps/client/package.json
COPY apps/server/package.json ./apps/server/package.json
COPY packages/shared/package.json ./packages/shared/package.json

RUN pnpm install --frozen-lockfile

COPY . .

ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN mkdir -p apps/client/public/themes && pnpm build

FROM node:24-alpine AS api

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3001 \
    SQLITE_PATH=/app/data/votes.sqlite \
    THEME_CONFIG_PATH=/app/config/themes.json

COPY --from=build /workspace/apps/server/dist ./apps/server/dist
COPY --from=build /workspace/apps/server/package.json ./apps/server/package.json
COPY --from=build /workspace/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /workspace/packages/shared/src ./packages/shared/src

RUN mkdir -p /app/node_modules/@theme-voting /app/data \
    && ln -s ../../packages/shared /app/node_modules/@theme-voting/shared \
    && chown -R node:node /app

USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/server/dist/index.js"]

FROM nginx:stable-alpine AS web

COPY --from=build /workspace/apps/client/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
