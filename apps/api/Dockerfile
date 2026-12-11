# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS base
# Prisma's query engine needs OpenSSL on Alpine.
RUN apk add --no-cache openssl && corepack enable
ENV HUSKY=0
WORKDIR /repo

FROM base AS build
# Manifests first, so the dependency layer is cached until they change.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/api/prisma apps/api/prisma
RUN pnpm install --frozen-lockfile --filter @event-booking/api...
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter @event-booking/api build
# A self-contained copy with production dependencies only; its install regenerates the Prisma client.
RUN pnpm --filter @event-booking/api deploy --prod --legacy /out \
  && cp -r apps/api/dist /out/dist

FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
# Apply pending migrations, then start; the Prisma CLI is a runtime dependency for this step.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node --enable-source-maps dist/server.js"]
