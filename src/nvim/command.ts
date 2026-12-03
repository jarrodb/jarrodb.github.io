import { defineCommand, RiteError, type CommandDef, type Proc } from "riteshjs"
import config from "./init.lua?raw"
import { Nvim } from "./rpc"
import { Screen } from "./screen"

const ESC = "\x1b["
// dracula.nvim, vendored at the commit in the owner's lazy-lock.json, installed as a start package.
const PLUGINS = Object.entries(import.meta.glob<string>("./dracula.nvim/**/*.lua", { query: "?raw", import: "default", eager: true }))
const plugins = (home: string) => PLUGINS.map(([path, data]) => ({ path: `${home}/.local/share/nvim/site/pack/vendor/start/${path.slice(2)}`, data }))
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
  /** Keeps a file the editor wrote, so it is there after a reload. Throws if it cannot. */
  saveFile(path: string, data: string): void
  savedPaths(): string[]
  forgetFile(path: string): void
}

type File = { path: string; data: string | null }
// The home tree is small; the bound keeps a runaway one from stalling startup.
const MAX_FILES = 500

/** The user's whole home tree, so :edit and file browsing see what the shell has. */
async function homeFiles(p: Proc, home: string): Promise<File[]> {
  const out: File[] = []
  const walk = async (dir: string): Promise<void> => {
    let entries
    try {
      entries = await p.fs.list(dir, "/")
    } catch {
      return
    }
    for (const e of entries) {
      if (out.length >= MAX_FILES) return
      const path = `${dir}/${e.name}`
      if (e.type === "dir") {
        // Directories, even empty ones, exist on the editor side too.
        out.push({ path: `${path}/`, data: null })
        await walk(path)
      } else if (e.type === "file") {
        try {
          out.push({ path, data: await p.fs.read(path, "/") })
        } catch {
          // unreadable: leave it out
        }
      }
    }
  }
  await walk(home)
  return out
}

/** Files named on the command line, from anywhere in the shell's filesystem. */
async function argFiles(p: Proc, args: readonly string[]): Promise<File[]> {
  const out: File[] = []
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

      const home = p.env.HOME ?? `/home/${host.user()}`
      await tty.raw(`${ESC}?1049h${ESC}2J${ESC}H  loading neovim...`)
      let cols = tty.cols
      let rows = tty.rows
      const screen = new Screen(cols, rows)
      const tree = await homeFiles(p, home)
      // Saved files the shell has since removed: stop restoring them.
      for (const path of host.savedPaths()) {
        const gone = await p.fs.stat(path, "/").then(() => false, (e: unknown) => e instanceof RiteError && e.errno === "ENOENT")
        if (gone) host.forgetFile(path)
      }
      const boot = [...tree, ...(await argFiles(p, p.args))]
      const nvim = new Nvim(base, {
        args: [...p.args],
        files: [...plugins(home), ...boot],
        config,
        cwd: p.cwd,
        user: host.user(),
        home,
      })
      // tty.raw is async; keep frames in order.
      let writes = Promise.resolve()
      const write = (s: string) => { writes = writes.then(() => tty.raw(s)) }
      // Each write goes into the shell's filesystem and the browser's store before
      // the editor's write finishes, so a failure keeps the buffer modified.
      const loaded = new Set(boot.map((f) => f.path))
      nvim.handle("jarrod.md:write", async (params) => {
        const [path, data] = params as [string, string]
        const known = path === home || path.startsWith(`${home}/`) || loaded.has(path)
        // Outside the home tree only files the editor was given, or new ones: a
        // shell file it never saw would be replaced by whatever the editor wrote.
        if (!known && (await p.fs.stat(path, "/").then(() => true, () => false))) {
          throw new Error(`${path} was not opened from the shell; open it with nvim ${path}`)
        }
        const before = await p.fs.read(path, "/").catch(() => undefined)
        const dir = path.slice(0, path.lastIndexOf("/")) || "/"
        await p.fs.mkdir(dir, "/", { parents: true }).catch(() => undefined)
        await p.fs.write(path, "/", data, { mode: "truncate" })
        try {
          host.saveFile(path, data)
        } catch (e) {
          // Not kept: put the shell back so the failed write changed nothing.
          if (before === undefined) await p.fs.remove(path, "/").catch(() => undefined)
          else await p.fs.write(path, "/", before, { mode: "truncate" }).catch(() => undefined)
          throw e
        }
        loaded.add(path)
        return true
      })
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
        // The write hook calls back on this channel.
        const [chan] = (await nvim.request("nvim_get_api_info")) as [number]
        nvim.notify("nvim_set_var", ["jarrod_channel", chan])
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
      // The editor may have exited before it could show these.
      return code
    },
  }))
}
