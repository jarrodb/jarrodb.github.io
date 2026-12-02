# jarrod.md as a rite terminal

## Goal

jarrod.md opens straight into a rite shell with Jarrod's content, instead of a mkdocs page and a separate demo at /ritesh. Visitors are recognized when they come back and keep their history. Later: games, graphics, server accounts, and vim.

## Constraints

- Static hosting on GitHub Pages, CNAME `jarrod.md`. jarrod.md/ritesh/ stays the ritesh repo's project page.
- riteshjs from npm, pinned. Library gaps are fixed in ritesh.
- No backend in this phase.

## Design

### Site

Vite + TypeScript. `index.html` is a terminal window: title bar (`user@jarrod.md`, size, theme button), the terminal, and a tmux status line with `about`, `posts`, `projects`, and a link to /ritesh/.

Filesystem under `/home/<user>`:

| Path | Content |
|---|---|
| `about.md` | `content/about.md` |
| `contact` | links |
| `posts/*.md` | `posts/YYYY-MM-DD-slug.md`, bundled with `import.meta.glob` |
| `projects/<name>` | action inodes that open the GitHub repo |

Commands: `login <name>`, `logout`, `posts`, `theme [name]`, plus `riteshjs/net`.

Theme `signal`: carbon background, vermilion accent, Geist Mono (its block glyphs fill the cell, so the banner renders). The ritesh themes stay available.

### Users

```mermaid
sequenceDiagram
  participant V as visitor
  participant P as page
  participant S as localStorage
  participant R as rite
  P->>S: load identity
  P->>S: record visit for current user
  P->>R: createRite(user, motd with last visit)
  V->>R: login sam
  R->>P: host.switchUser("sam")
  P->>S: save, record visit
  P->>R: dispose, createRite(user: sam)
```

- Identity: `{ user, users: { name: { first, last, count } } }` under `jarrod.md:identity`.
- Names: `[a-z][a-z0-9_-]{0,15}`. `root`, `jarrod`, `admin` reserved.
- History is per user because ritesh keys `"local"` history by host and user.
- Blocked or corrupt storage falls back to `guest` and the session still works.
- A nickname, not authentication.

### Deploy

`.github/workflows/pages.yml` runs lint, unit, and e2e on every push and PR, and deploys `dist/` from `main`. The repo's Pages source moves from the legacy `gh-pages` branch to GitHub Actions; that is a settings change made by the owner at merge time.

## Later sub-projects

Each gets its own spec.

1. **ritesh rich tty** (ritesh repo). Key-at-a-time input and an alternate screen for full-screen programs; inline images (xterm image addon); an effects canvas over or behind the terminal; browser APIs (clipboard, notifications, WebAudio, fullscreen). On by default, a host option turns it off. Browser panes (iframes, splits) come after.
2. **Games** on rich tty, here or as ritesh eggs.
3. **Server accounts**. The ritesh Go server with `Authenticate`, server-side history and homes, sync from the browser identity. Enables `who`, `wall`, multiplayer.
4. **vim**. Options: a vi-mode editor in rite, neovim compiled to wasm, or nvim on the server over a PTY (conflicts with ritesh's rule that server output is never `raw`). Decided in its own spec once rich tty exists.

## Phase plan

1. Site, identity, themes, posts, tests, Pages workflow (this branch).
2. Owner switches Pages source to Actions and merges.
3. ritesh rich tty spec.

## Decisions

<<<<<<< Claude
Rebuild jarrodb.github.io with Vite and riteshjs from npm.
||| Options
Rebuild jarrodb.github.io; put the site inside the ritesh repo; a new repo.
=======
Owner chose the rebuild: library and personal site stay separate.
>>>>>>> resolved

<<<<<<< Claude
Browser-local identity first, server accounts later.
||| Options
Browser-local first; real accounts from day one; anonymous only.
=======
Owner chose browser-local first.
>>>>>>> resolved

<<<<<<< Claude
Rich tty graphics scope: inline images, effects layer, browser APIs. Browser panes later.
=======
Owner agreed.
>>>>>>> resolved

<<<<<<< Claude
Geist Mono over Azeret Mono.
||| Reason
Azeret's block glyphs left gaps in the xterm grid and the banner was unreadable; Geist's fill the cell.
=======
Pending owner review.
>>>>>>> open
