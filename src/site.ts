import type { InodeSpec } from "riteshjs"
import { ago, GUEST, type Visits } from "./identity"
import type { Post } from "./posts"

export const HOSTNAME = "jarrod.md"

const PROJECTS: Record<string, string> = {
  ritesh: "https://github.com/jarrodb/ritesh",
  sipgo: "https://github.com/jarrodb/sipgo",
  diago: "https://github.com/jarrodb/diago",
  "projectile.nvim": "https://github.com/jarrodb/projectile.nvim",
  corne: "https://github.com/jarrodb/corne",
}

export const CONTACT: Record<string, string> = {
  github: "https://github.com/jarrodb",
}

export function home(user: string): string {
  return `/home/${user}`
}

export function filesystem(user: string, about: string, posts: Post[]): { files: Record<string, string>; inodes: Record<string, InodeSpec> } {
  const h = home(user)
  const files: Record<string, string> = {
    [`${h}/about.md`]: about,
    [`${h}/contact`]: Object.entries(CONTACT).map(([k, v]) => `${k.padEnd(8)} ${v}\n`).join(""),
  }
  for (const p of posts) files[`${h}/posts/${p.file}`] = p.body
  const inodes: Record<string, InodeSpec> = {}
  for (const [name, url] of Object.entries(PROJECTS)) {
    inodes[`${h}/projects/${name}`] = { type: "action", action: { open: url } }
  }
  return { files, inodes }
}

const bold = (s: string) => `\x1b[1m${s}\x1b[0m`
const dim = (s: string) => `\x1b[90m${s}\x1b[0m`
const cmd = (name: string, what: string) => `  ${bold(name.padEnd(12))} ${dim(what)}`

/** Lines stay within 40 columns so a phone shows them whole. */
export function motd(user: string, previous: Visits | undefined, now: number): string {
  const greeting = !previous
    ? user === GUEST ? "hi. this is jarrod's terminal." : `hi ${user}. first time under this name.`
    : `welcome back${user === GUEST ? "" : `, ${user}`}. last here ${ago(previous.last, now)}, visit ${previous.count + 1}.`
  return [
    "",
    bold("   █ ▄▀█ █▀█ █▀█ █▀█ █▀▄"),
    bold(" █▄█ █▀█ █▀▄ █▀▄ █▄█ █▄▀") + dim(" .md"),
    "",
    greeting,
    "",
    cmd("cat about.md", "who this is"),
    cmd("posts", "what I wrote"),
    cmd("ls projects", "cd into one to open it"),
    cmd("login name", "so the shell remembers you"),
    cmd("theme", "list or switch colors"),
    "",
    "type help. there is more than one way in.",
    "",
  ].join("\n")
}
