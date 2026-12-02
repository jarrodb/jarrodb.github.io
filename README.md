# jarrod.md

Jarrod's site: a [rite](https://github.com/jarrodb/ritesh) terminal at the root of jarrod.md.

```mermaid
flowchart LR
  posts[posts/*.md] --> vite
  about[content/about.md] --> vite
  src[src/*.ts] --> vite
  vite --> dist --> pages[GitHub Pages, jarrod.md]
```

## Setup

```sh
npm ci
```

Node 24.

## Run

```sh
npm run dev       # http://127.0.0.1:4178
npm run build     # dist/
```

## Write a post

Add `posts/YYYY-MM-DD-slug.md`. The first `# ` line is its title. It shows up in `posts` and at `~/posts/`.

## Test

```sh
npm run lint      # eslint, tsc
npm test          # vitest
npm run e2e       # Playwright: Chromium, Firefox, WebKit
```

On NixOS, point Playwright at a system Chromium: `CHROMIUM_PATH=$(nix build --no-link --print-out-paths nixpkgs#chromium)/bin/chromium npm run e2e -- --project=chromium`.

## Users

`login <name>` stores a name in the browser and restarts the shell under it, so each name gets its own history. It is a nickname, not authentication.
