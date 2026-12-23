# Defly client and server

Needs Node 22.5+, pnpm and Rust 1.88+.

```bash
pnpm install
```

Start everything, with the client reloading as you edit it, at http://localhost:5173:

```bash
pnpm dev
```

Or build everything and start it like the live site, at http://localhost:8000:

```bash
pnpm serve
```

`pnpm start` only starts what is already built (Railway uses this), and `pnpm test` runs the server's tests. Server details: [docs/SERVER.md](docs/SERVER.md). How the client differs from the live one: [docs/CLIENT.md](docs/CLIENT.md).

Set `ADMIN_PASS` (see `.env.example`) to use the admin dashboard at `/admin`.
