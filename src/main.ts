import { createRite, type Rite } from "riteshjs"
import * as net from "riteshjs/net"
import "@fontsource/geist-mono/400.css"
import "@fontsource/geist-mono/600.css"
import "riteshjs/rite.css"
import about from "../content/about.md?raw"
import { commands } from "./commands"
import { snakeCommand } from "./games/command"
import { netrisCommand } from "./games/netris/command"
import { nvimCommands } from "./nvim/command"
import { captureNvim } from "./nvim/keys"
import { captureKeys } from "./keys"
import * as identity from "./identity"
import { parsePosts } from "./posts"
import { homeStore } from "./home"
import { filesystem, HOSTNAME, motd } from "./site"
import { DEFAULT_THEME, THEMES, THEME_NAMES, isThemeName, type ThemeName } from "./themes"

const posts = parsePosts(import.meta.glob<string>("../posts/*.md", { query: "?raw", import: "default", eager: true }))

function storage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

const THEME_KEY = "jarrod.md:theme"
const root = document.documentElement
function el(id: string): HTMLElement {
  const e = document.getElementById(id)
  if (!e) throw new Error(`page is missing #${id}`)
  return e
}
const term = el("term")
const who = el("who")
const size = el("size")
const themeButton = el("theme")
const themeLabel = el("theme-name")
const clock = el("clock") as HTMLTimeElement

// A command to run again after the one-time reload that turns on isolation.
const RESUME_KEY = "jarrod.md:resume"
const TRIED_KEY = "jarrod.md:isolate-tried"
function session(): Storage | undefined {
  try {
    return window.sessionStorage
  } catch {
    return undefined
  }
}
const resume = (() => {
  try {
    const raw = session()?.getItem(RESUME_KEY)
    session()?.removeItem(RESUME_KEY)
    const v = (raw ? JSON.parse(raw) : undefined) as { argv?: unknown; cwd?: unknown } | undefined
    const argv = v?.argv
    if (!Array.isArray(argv) || !argv.every((s) => typeof s === "string") || typeof v?.cwd !== "string") return undefined
    return { argv, cwd: v.cwd }
  } catch {
    return undefined
  }
})()
// A leading ~ is quoted so a literal one is not expanded on the replay.
const quote = (s: string) => (/^[\w./+-][\w./~+-]*$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`)

let id = identity.load(storage())
// The reload for isolation is not a new visit.
const visited = resume ? { id, previous: undefined } : identity.visit(id, Date.now())
id = visited.id
identity.save(storage(), id)

const storedTheme = (() => {
  try {
    return storage()?.getItem(THEME_KEY)
  } catch {
    return null
  }
})()
let theme: ThemeName = isThemeName(storedTheme) ? storedTheme : DEFAULT_THEME
let rite: Rite | undefined
let resizeOff: (() => void) | undefined

const nextTheme = (name: ThemeName): ThemeName => THEME_NAMES[(THEME_NAMES.indexOf(name) + 1) % THEME_NAMES.length] ?? DEFAULT_THEME

function applyTheme(name: ThemeName): void {
  theme = name
  const { term: t, chrome } = THEMES[name]
  const s = root.style
  s.setProperty("--bg", chrome.bg)
  s.setProperty("--bar", chrome.bar)
  s.setProperty("--bar-fg", chrome.barFg)
  s.setProperty("--rule", chrome.rule)
  s.setProperty("--accent", chrome.accent)
  s.setProperty("--on-accent", chrome.onAccent)
  s.colorScheme = chrome.scheme
  rite?.setTheme(t)
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", chrome.bg)
  themeLabel.textContent = name
  themeButton.setAttribute("aria-label", `theme: ${name}, switch to ${nextTheme(name)}`)
  try {
    storage()?.setItem(THEME_KEY, name)
  } catch {
    // not remembered; still applied
  }
}

const host = {
  user: () => id.user,
  switchUser: (user: string) => {
    id = identity.switchUser(id, user)
    const v = identity.visit(id, Date.now())
    id = v.id
    identity.save(storage(), id)
    // Let the running command finish before the shell it runs in goes away.
    setTimeout(() => { start(v.previous) }, 0)
  },
  theme: () => theme,
  setTheme: applyTheme,
  keys: (onKey: (key: string) => void) => captureKeys(term, onKey),
  captureNvim: (onKey: (k: string) => void, onPaste: (text: string) => void) => captureNvim(term, onKey, onPaste),
  saved: () => rite?.saved() ?? Promise.resolve(),
  reloadIsolated: async (argv: readonly string[], cwd: string): Promise<boolean> => {
    const s = session()
    // Once per tab: a hard reload skips the service worker, and some browsers refuse it.
    if (!("serviceWorker" in navigator) || !s || s.getItem(TRIED_KEY)) return false
    s.setItem(TRIED_KEY, "1")
    s.setItem(RESUME_KEY, JSON.stringify({ argv, cwd }))
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}isolate.js`)
      await navigator.serviceWorker.ready
      // What the visitor did in their home before this is kept through the reload.
      await rite?.saved().catch(() => undefined)
    } catch {
      s.removeItem(RESUME_KEY)
      return false
    }
    location.reload()
    // The page is going away; keep the command waiting until it does.
    return new Promise<boolean>(() => undefined)
  },
  best: (game: string) => {
    try {
      const key = `jarrod.md:best:${id.user}:`
      const store = storage()
      const score = store?.getItem(key + game)
        ?? (game === "netris-wins" ? store?.getItem(key + "slab-wins") : null)
      const n = Number(score)
      return Number.isSafeInteger(n) && n > 0 ? n : 0
    } catch {
      return 0
    }
  },
  setBest: (game: string, score: number) => {
    try {
      storage()?.setItem(`jarrod.md:best:${id.user}:${game}`, String(score))
    } catch {
      // not remembered
    }
  },
}

function start(previous: identity.Visits | undefined): void {
  resizeOff?.()
  rite?.dispose()
  term.replaceChildren()
  const site = filesystem(id.user, about, posts)
  const files = site.files
  const inodes = site.inodes
  rite = createRite({
    element: term,
    hostname: HOSTNAME,
    user: id.user,
    motd: motd(id.user, previous, Date.now()),
    theme: THEMES[theme].term,
    font: { family: "'Geist Mono', ui-monospace, monospace", size: window.innerWidth < 640 ? 12 : 15 },
    commands: [...commands(host, posts), snakeCommand(host), netrisCommand(host), ...nvimCommands(host), ...net.commands()],
    files,
    inodes,
    // The visitor's home, per user, kept across visits.
    persist: { key: `jarrod.md:${id.user}`, store: homeStore(storage(), id.user) },
  })
  // For the e2e tests: rite.saved() before a reload.
  Object.assign(window, { rite })
  who.textContent = `${id.user}@${HOSTNAME}`
  const showSize = ({ cols, rows }: { cols: number; rows: number }) => { size.textContent = `${cols}×${rows}` }
  showSize(rite.size)
  resizeOff = rite.onResize(showSize)
  rite.focus()
}

const tick = () => {
  const now = new Date()
  clock.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
  clock.dateTime = now.toISOString()
}
tick()
setInterval(tick, 15000)

new ResizeObserver(() => rite?.fit()).observe(term)
themeButton.addEventListener("click", () => {
  applyTheme(nextTheme(theme))
  rite?.focus()
})
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-run]")) {
  b.addEventListener("click", () => {
    const line = b.dataset.run
    if (line) void rite?.exec(line)
    rite?.focus()
  })
}

applyTheme(theme)
// xterm measures its cells when it is created: wait for the font.
// The font is self-hosted; the bound keeps a stalled load from leaving the page empty.
const boot = () => {
  start(visited.previous)
  if (resume && globalThis.crossOriginIsolated) {
    const r = rite
    void (async () => {
      await r?.exec(`cd ${quote(resume.cwd)}`)
      await r?.exec(resume.argv.map(quote).join(" "))
    })()
  }
}
const fontTimeout = new Promise<void>((resolve) => { setTimeout(resolve, 1500) })
Promise.race([document.fonts.load("15px 'Geist Mono'"), fontTimeout]).then(boot, boot)
