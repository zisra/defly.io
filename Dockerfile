# Client
FROM node:22-bookworm-slim AS client
WORKDIR /app
RUN npm install -g pnpm@10
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

# Game server (gcc compiles the bundled SQLite)
FROM rust:1-slim-bookworm AS server
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev && rm -rf /var/lib/apt/lists/*
WORKDIR /app/gameserver
COPY gameserver .
RUN cargo build --release --locked

# Node and pnpm are here because the Railway service starts the app with `pnpm start`.
FROM node:22-bookworm-slim
RUN npm install -g pnpm@10
WORKDIR /app
COPY package.json ./
COPY --from=server /app/gameserver/target/release/defly-server ./gameserver/target/release/
COPY --from=client /app/dist ./dist
COPY server/api/database/main.db ./server/api/database/main.db
CMD ["pnpm", "start"]
