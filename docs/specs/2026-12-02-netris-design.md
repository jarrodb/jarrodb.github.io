# netris: falling-block versus

## Goal

A two-player falling-block game in the spirit of 90s terminal versus games: clearing lines sends garbage rows to the opponent, first to top out loses. Ships now against a bot; later against people through a relay in k8s, with no change to the game code.

## Constraints

- Original name and look. The genre mechanics (seven tetrominoes, line clears, garbage) are common; no other game's name, art, or trade dress.
- Runs in jarrod.md on riteshjs 0.3.1. Keys come from the page-level capture (`src/keys.ts`) until ritesh ships key-at-a-time input.
- Static site: no network component yet, but the seams for it exist.

## Design

```mermaid
flowchart LR
  keys[src/keys.ts] --> cmd[netris/command.ts]
  cmd --> engine[netris/engine.ts]
  cmd <-->|Link| opp{opponent}
  opp --> bot[netris/bot.ts over pair]
  opp -.later.-> ws[WebSocket Link] -.-> relay[relay in k8s]
```

| Unit | Role |
|---|---|
| `engine.ts` | Pure rules. Well 10x20 plus 2 hidden rows, 7-bag from a seeded mulberry32, kicks, line clears, garbage. |
| `link.ts` | `Link { send, onMessage, close }` and the `Msg` union. `pair()` gives two in-memory ends. |
| `bot.ts` | Places pieces by a one-piece lookahead with a linear evaluation (height, lines, holes, bumpiness). Talks only through a `Link`. |
| `command.ts` | Rendering, input, the loop. Gets its opponent from a `Connect` function: `(seed) => { link, name, stop }`. |

### Rules

- Gravity 800 ms, 80 ms faster every 10 lines, floor 80 ms. A piece locks when gravity cannot move it.
- Attack: 1 line sends 0, 2 send 1, 3 send 2, 4 send 4. Rows sent cancel rows incoming first.
- Incoming garbage rises on the next lock that clears nothing, as rows with one hole at a seeded column.
- Topping out: the next piece does not fit at spawn, or garbage pushes blocks off the top.

### Messages

| `t` | Fields | Meaning |
|---|---|---|
| `hello` | `seed`, `name` | Join; both sides use the room's seed so the piece order matches. |
| `garbage` | `rows` | Rows sent to the receiver. |
| `board` | `rows`, `lines` | Snapshot of the sender's visible well for the opponent view. |
| `topout` | | Sender lost. |
| `rematch` | | Sender wants another game. |

### Controls

Arrows or hjkl move, up/x/k rotate, z rotates back, down/j soft drop, space hard drop, p pause, q quit. Touch: swipes move and rotate, tap hard drops.

### Layout

Wide (61+ columns): both wells at two columns per cell and a side panel. Narrow: the opponent's well at one column per cell, the panel below. Every block is a background-colored space so it stays on the cell grid; desktop uses 15px Geist Mono for a whole-pixel 9px cell.

## Relay (later)

A Go WebSocket service in k8s: rooms by name, two players per room, relays `Msg` JSON between them and assigns the seed. The client side is a `Link` over WebSocket plus a `Connect` that sends `hello`; `netris join <room>` selects it. Deployed with the repo's Helm conventions behind Gateway API and cert-manager.

## Phase plan

1. Engine, bot, versus UI on jarrod.md (this branch).
2. Relay service and Helm chart; WebSocket `Link`; `netris join <room>`.
3. Move input to ritesh rich tty when it ships; drop `src/keys.ts`.

## Decisions

<<<<<<< Claude
Ship against a bot first; keep the opponent behind a Link so the relay drops in.
=======
Owner agreed: deploy in k8s later, network component not needed yet.
>>>>>>> resolved

<<<<<<< Claude
Name: netris.
=======
Owner: rename the game to netris.
>>>>>>> resolved
