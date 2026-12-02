import { defineCommand, type CommandDef } from "riteshjs"
import { interval, newGame, step, turn, type Dir, type Snake } from "./snake"

export interface GameHost {
  /** Delivers keys typed into the terminal, and swipes as arrow keys, until the returned function is called. */
  keys(onKey: (key: string) => void): () => void
  best(game: string): number
  setBest(game: string, score: number): void
}

const KEYS: Record<string, Dir> = {
  ArrowUp: "up", w: "up", k: "up",
  ArrowDown: "down", s: "down", j: "down",
  ArrowLeft: "left", a: "left", h: "left",
  ArrowRight: "right", d: "right", l: "right",
}
const QUIT = new Set(["q", "Escape", "C-c"])

const ESC = "\x1b["
const dim = (s: string) => `${ESC}90m${s}${ESC}0m`
const bold = (s: string) => `${ESC}1m${s}${ESC}0m`
// Everything is drawn as background-colored spaces: a space is exactly one cell
// wide in any font, so nothing drifts off the grid the way glyph runs can.
const WALL = (n: number) => `${ESC}100m${" ".repeat(n)}${ESC}0m`
const HEAD = `${ESC}102m  ${ESC}0m`
const BODY = `${ESC}42m  ${ESC}0m`
const FOOD = `${ESC}101m  ${ESC}0m`

export function frame(s: Snake, best: number, status: string): string {
  const cells: string[][] = Array.from({ length: s.h }, () => Array.from({ length: s.w }, () => "  "))
  const food = cells[s.food.y]
  if (food) food[s.food.x] = FOOD
  s.body.forEach((p, i) => {
    const row = cells[p.y]
    if (row) row[p.x] = i === 0 ? HEAD : BODY
  })
  const lines = [
    `  ${bold("snake")}  score ${s.score}  best ${Math.max(best, s.score)}`,
    "  " + WALL(s.w * 2 + 2),
    ...cells.map((row) => "  " + WALL(1) + row.join("") + WALL(1)),
    "  " + WALL(s.w * 2 + 2),
    `  ${status}`,
  ]
  return `${ESC}H` + lines.map((l) => `${l}${ESC}K`).join("\r\n") + `${ESC}J`
}

export function snakeCommand(host: GameHost, rand: () => number = Math.random): CommandDef {
  return defineCommand({
    name: "snake",
    summary: "the old phone game",
    usage: "snake",
    run: async (p) => {
      const tty = p.tty
      if (!tty) {
        await p.err("snake: needs a terminal\n")
        return 1
      }
      const w = Math.min(28, Math.floor((tty.cols - 6) / 2))
      const h = Math.min(18, tty.rows - 5)
      // The frame is 2 + 2w + 2 columns and h + 4 rows; the terminal can shrink mid-game.
      const fits = () => tty.cols >= w * 2 + 4 && tty.rows >= h + 4
      if (w < 10 || h < 8) {
        await p.err("snake: terminal too small; make the window bigger\n")
        return 1
      }

      let game = newGame(w, h, rand)
      // Flipped by the key handler between awaits.
      const st = { paused: false, quit: false, restart: false }
      // A function, so the check after an await is not narrowed away.
      const quitting = () => st.quit
      let wake: (() => void) | undefined
      const poke = () => { wake?.() }
      const nap = (ms: number) => new Promise<void>((resolve) => {
        const t = setTimeout(resolve, ms)
        wake = () => { clearTimeout(t); resolve() }
      })

      const onAbort = () => { st.quit = true; poke() }
      p.signal.addEventListener("abort", onAbort)
      const off = host.keys((key) => {
        if (QUIT.has(key)) { st.quit = true; poke(); return }
        if (game.over) {
          if (key === "r" || key === "Enter" || key === " ") { st.restart = true; poke() }
          return
        }
        if (key === " " || key === "p") { st.paused = !st.paused; poke(); return }
        const dir = KEYS[key]
        if (dir && !st.paused) game = turn(game, dir)
      })

      const best = host.best("snake")
      let record = best
      const help = dim("arrows, wasd, hjkl or swipe · space pauses · q quits")
      await tty.raw(`${ESC}?1049h${ESC}?25l${ESC}2J`)
      try {
        while (!st.quit) {
          if (game.over) {
            if (game.score > record) {
              record = game.score
              host.setBest("snake", record)
            }
            await tty.raw(fits()
              ? frame(game, record, `${bold("game over")}. ${dim("r plays again · q quits")}`)
              : `${ESC}H${ESC}2J  ${bold("game over")}. r plays again, q quits.`)
            await nap(fits() ? 60_000 : 250)
            if (st.restart) {
              st.restart = false
              game = newGame(w, h, rand)
            }
            continue
          }
          if (!fits()) {
            st.paused = true
            await tty.raw(`${ESC}H${ESC}2J  ${bold("snake")}: window too small. make it bigger, or q quits.`)
            await nap(250)
            continue
          }
          await tty.raw(frame(game, record, st.paused ? `${bold("paused")}. ${dim("space resumes")}` : help))
          await nap(st.paused ? 60_000 : interval(game.score))
          if (!st.paused && !quitting()) game = step(game, rand)
        }
      } finally {
        if (game.score > record) host.setBest("snake", game.score)
        off()
        p.signal.removeEventListener("abort", onAbort)
        await tty.raw(`${ESC}?25h${ESC}?1049l`)
      }
      await p.out(`snake: score ${game.score}, best ${Math.max(record, game.score)}\n`)
      return 0
    },
  })
}
