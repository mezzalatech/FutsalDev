FROM oven/bun:latest

WORKDIR /app

# Copy package files
COPY package.json ./
COPY apps/api/package.json ./apps/api/

# Install dependencies
RUN bun install --filter api

# Copy source code and database
COPY apps/api ./apps/api
COPY apps/web/src/lib/mock-data.ts ./apps/web/src/lib/mock-data.ts
COPY apps/web/src/lib/types.ts ./apps/web/src/lib/types.ts

WORKDIR /app/apps/api

# Ensure DB is ready
RUN bun run src/db/seed.ts

EXPOSE 3001

CMD ["bun", "run", "src/index.ts"]
