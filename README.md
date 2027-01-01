# Defly client and server

The browser client and the game server for FFA, Team, Defuse and 1v1, with tournaments and an admin dashboard.

## Start

Needs Node 22.5+, pnpm and Rust 1.88+.

```bash
pnpm install
```

| Command | |
| --- | --- |
| `pnpm dev` | Starts everything at http://localhost:5173. The client reloads as you edit it. |
| `pnpm serve` | Builds the client, then builds and starts the server, at http://localhost:8000. |
| `pnpm build` | Builds everything as on the live site. The server takes about 40 seconds. |
| `pnpm start` | Starts what `pnpm build` has built. Railway uses this. |
| `pnpm test` | Runs the server's tests. |
| `pnpm format` | Brings JavaScript, CSS and JSON into the same style. |
| `pnpm check` | Only reports what has another style, and mistakes such as unknown or unused variables. |
| `pnpm compare` | Plays the same games in an older client and in yours, and shows what differs. See [docs/client.md](docs/client.md#comparing-two-versions). |
| `pnpm maps` | Builds the maps in `maps/src`. See [maps/README.md](maps/README.md). |

To play on the same Wi-Fi, run `pnpm serve` on one computer and open the **Network** URL it prints on the other devices. If several addresses appear, use the one for the Wi-Fi interface.

`dev`, `serve` and `test` build the server with the `fast` profile in `gameserver/Cargo.toml`: a change takes a second or two, but the server runs up to 40% slower than the one from `pnpm build`.

The style is set in `biome.jsonc`: tabs, single quotes, 80 columns. Install the Biome extension in your editor and choose it as the formatter for this project, so that saving a file gives the same result.

The dashboard is at http://localhost:8000/admin.

## Settings in `.env`

Copy `.env.example` to `.env`. Everything is optional, except that the dashboard stays closed without `ADMIN_PASS`. Restart the server after a change.

| Variable | Default | |
| --- | --- | --- |
| `ADMIN_PASS` | none | Password of the dashboard |
| `ADMIN_USER` | `admin` | User name of the dashboard |
| `PORT` | `8000` | Where the server listens. Railway sets it. |
| `PUBLIC_SERVER_URL` | the address of the page | The address players connect to, without `https://`. Only needed if the page does not come from the game server itself. |
| `DATABASE` | `data/main.db` | The file with settings, maps, tournaments and results |
| `DIST` | `dist` | The folder with the built client |
| `PIRATES` | off | `1` turns FFA into a pirate show for one person per room. A larger number skips that many seconds of it. |

Everything about the game itself, such as bots, maps and smoothing, is changed in the dashboard and not here.

## Documentation

| | |
| --- | --- |
| [Server](docs/server.md) | Rules of the game, dashboard, code, deploying |
| [Client](docs/client.md) | Page addresses, the files of the client, and every difference to the client of defly.io |
| [Skins and maps](docs/skins.md) | What is in their files, how they are loaded, and how to add and configure them |
| [Accuracy](docs/accuracy.md) | How close the server is to defly.io: what is measured, what is not, what differs on purpose |
| [Snappiness](docs/snappiness.md) | What causes delay, what hides it, and what to change |
| [1v1 bot](docs/1v1-bot.md) | How the computer opponent works, with the paper about it |
