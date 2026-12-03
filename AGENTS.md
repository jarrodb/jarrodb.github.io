# AGENTS.md

## Project

jarrod.md, Jarrod's personal site. The root page is a rite terminal (`riteshjs` from npm) with his files, posts, and commands. Static, built with Vite, deployed to GitHub Pages with the `jarrod.md` CNAME. The ritesh library demo lives at jarrod.md/ritesh/ from the ritesh repo's own Pages.

Design: `docs/specs/2026-12-01-rite-site-design.md`.

## Architecture

```mermaid
flowchart LR
  main[src/main.ts] --> identity[src/identity.ts]
  main --> site[src/site.ts]
  main --> commands[src/commands.ts]
  main --> themes[src/themes.ts]
  site --> posts[src/posts.ts]
  main -->|createRite| riteshjs
```

- `identity.ts`: visitor name and visits in localStorage. Pure functions over a `KeyValue`; storage errors fall back to guest.
- `site.ts`: the filesystem (home, about, contact, posts, project links) and the motd.
- `commands.ts`: `login`, `logout`, `posts`, `theme`. They reach the page only through the `Host` interface.
- `games/`: `snake.ts` holds the rules (pure, tested); `command.ts` draws it with `tty.raw` on the alternate screen.
- `games/netris/`: falling-block versus. Pure engine, a bot, and a `Link` seam for the future k8s relay. See `docs/specs/2026-12-02-netris-design.md`.
- `nvim/`: the `nvim`, `vim`, `vi`, and `neovim` commands. Neovim's official wasm build (vendored in `public/nvim/`) runs `--embed` in a worker with the owner's options and dracula.nvim (vendored in `src/nvim/dracula.nvim/` at the owner's lazy-lock commit); `screen.ts` turns its `ext_linegrid` redraws into ANSI. It needs SharedArrayBuffer, so `public/isolate.js`, a service worker, adds COOP/COEP (GitHub Pages cannot), and the first `nvim` reloads the page once. `/ritesh/` is left out of isolation because it loads other origins. `:w` saves into the shell's filesystem; see `public/nvim/README.md`.
- `home.ts`: the store for riteshjs `persist`, which keeps each user's home in IndexedDB across visits. It moves files saved by the older localStorage editor save into the first stored home.
- `main.ts`: DOM wiring. `login` restarts rite under the new user; ritesh keys history by host and user.

## Setup

```bash
npm ci
```

## Run

```bash
npm run dev
npm run build
```

## Test

```bash
npm run lint
npm test
npm run e2e
```

## Principles

- Library-first. Gaps in riteshjs (key input, alternate screen, graphics) are fixed in the ritesh repo. One stopgap: `src/keys.ts` captures keys at the page for `snake` until ritesh's rich tty ships; then the game moves to that API and `keys.ts` goes.
- Content is files: posts in `posts/`, about in `content/`.
- Run linters and tests before completing work.

## Code Conventions

### Git

- Feature branches from main: `feat/`, `fix/`, `chore/`, `hotfix/`.
- Never commit to main. Never push without explicit ask.
- Signed commits. Conventional prefixes. Single line, imperative subjects. No Co-Authored-By trailers.
- Squash merge preferred.

### TypeScript

- Strict, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`. ESM only.
- TypeScript stays on 6.0 until typescript-eslint supports 7.
- Dependencies pinned to exact versions.

### Testing

- Vitest for modules, table-driven. Playwright on Chromium, Firefox, WebKit for the page. No sleep-based timing.

### Frontend Design

Use the `impeccable` skill for UI work. Context in `PRODUCT.md`.

## README Policy

- For human consumption. Concise. No em-dashes. No AI prose.

## Specs

- Design specs: `docs/specs/YYYY-MM-DD-<topic>-design.md`. Marker blocks in specs are decision records.
