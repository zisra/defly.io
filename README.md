# Defly client and server

Needs Node 22.5+, pnpm and Rust 1.88+.

```bash
pnpm install
```

```bash
pnpm build && pnpm build-server
```

```bash
pnpm start
```

Then open http://localhost:8000. For client work run `pnpm socket` and `pnpm dev` side by side. Server details: [docs/SERVER.md](docs/SERVER.md).

## To-do
- Admin dashboard (the admin API exists, there is no page for it)
- Bots using ML
- Fix styling of skin preview
