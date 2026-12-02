import { defineCommand, type CommandDef, type Proc } from "riteshjs"
import config from "./init.lua?raw"
import { Nvim } from "./rpc"
import { Screen } from "./screen"

const ESC = "\x1b["
// dracula.nvim, vendored at the commit in the owner's lazy-lock.json, installed as a start package.
const PACK = "/home/user/.local/share/nvim/site/pack/vendor/start/"
const plugins = Object.entries(import.meta.glob<string>("./dracula.nvim/**/*.lua", { query: "?raw", import: "default", eager: true }))
  .map(([path, data]) => ({ path: PACK + path.slice(2), data }))
export const NAMES = ["nvim", "vim", "vi", "neovim"] as const

export interface NvimHost {
  user(): string
  /** Routes every key and paste to the editor until the returned function runs. */
  captureNvim(onKey: (k: string) => void, onPaste: (text: string) => void): () => void
  /**
   * Shared memory needs a cross-origin isolated page. When it is off, this
   * reloads once with isolation on and runs argv again; the promise settles
   * only if that cannot happen, with false.
   */
  reloadIsolated(argv: readonly string[], cwd: string): Promise<boolean>
}

/** Copies the named site files into the editor's filesystem at the same paths. */
async function files(p: Proc, args: readonly string[]): Promise<Array<{ path: string; data: string | null }>> {
  const out: Array<{ path: string; data: string | null }> = []
  for (const a of args) {
    if (a.startsWith("-") || a.startsWith("+")) continue
    const path = p.fs.resolve(a, p.cwd)
    try {
      out.push({ path, data: await p.fs.read(path, p.cwd) })
    } catch {
      // A new file: the editor gets its directory so :w works.
      out.push({ path, data: null })
    }
  }
  return out
}

export function nvimCommands(host: NvimHost, base = `${import.meta.env.BASE_URL}nvim/`): CommandDef[] {
  return NAMES.map((name) => defineCommand({
    name,
    summary: name === "nvim" ? "Neovim, the real one, in your browser" : "Neovim",
    usage: `${name} [file...]`,
    run: async (p) => {
      const tty = p.tty
      if (!tty) {
        await p.err(`${name}: needs a terminal\n`)
        return 1
      }
      if (!globalThis.crossOriginIsolated) {
        await p.out(`${name}: one-time reload to turn on shared memory...\n`)
        await host.reloadIsolated([name, ...p.args], p.cwd)
        await p.err(`${name}: this browser cannot give the editor shared memory\n`)
        return 1
      }

      await tty.raw(`${ESC}?1049h${ESC}2J${ESC}H  loading neovim...`)
      let cols = tty.cols
      let rows = tty.rows
      const screen = new Screen(cols, rows)
      const nvim = new Nvim(base, {
        args: [...p.args],
        files: [...plugins, ...(await files(p, p.args))],
        config,
        cwd: p.cwd,
        user: host.user(),
      })
      // tty.raw is async; keep frames in order.
      let writes = Promise.resolve()
      const write = (s: string) => { writes = writes.then(() => tty.raw(s)) }
      nvim.on("redraw", (events) => {
        const out = screen.redraw(events)
        if (out) write(out)
      })
      const timeout = (ms: number, what: string) => {
        const t = new Promise<never>((_, rej) => setTimeout(() => { rej(new Error(`${what} timed out`)) }, ms))
        t.catch(() => undefined)
        return t
      }
      // ^C reaches the shell until the editor is up.
      const aborted = new Promise<never>((_, rej) => { p.signal.addEventListener("abort", () => { rej(new Error("interrupted")) }, { once: true }) })
      const exited = nvim.exited.then((c) => { throw new Error(`exited with ${c} while starting`) })
      // These lose the race once the editor is up; mark them handled.
      for (const pr of [aborted, exited]) pr.catch(() => undefined)
      let off = () => undefined as void
      let resize: ReturnType<typeof setInterval> | undefined
      let code: number
      try {
        await Promise.race([nvim.ready, exited, aborted, timeout(90_000, "loading")])
        // One request: the worker's stdin hint delivers it even if it lands before the editor polls.
        await Promise.race([nvim.request("nvim_ui_attach", [cols, rows, { rgb: true, ext_linegrid: true }]), exited, aborted, timeout(20_000, "starting")])
        off = host.captureNvim(
          (k) => { nvim.notify("nvim_input", [k]) },
          (text) => { nvim.notify("nvim_paste", [text, true, -1]) },
        )
        resize = setInterval(() => {
          if (tty.cols === cols && tty.rows === rows) return
          cols = tty.cols
          rows = tty.rows
          nvim.notify("nvim_ui_try_resize", [cols, rows])
        }, 200)
        code = await nvim.exited
      } catch (e) {
        await writes
        await tty.raw(`${ESC}0m${ESC}0 q${ESC}?25h${ESC}?1049l`)
        await p.err(`${name}: ${e instanceof Error ? e.message : String(e)}\n`)
        return 1
      } finally {
        clearInterval(resize)
        off()
        nvim.kill()
      }
      await writes
      await tty.raw(`${ESC}0m${ESC}0 q${ESC}?25h${ESC}?1049l`)
      return code
    },
  }))
}
