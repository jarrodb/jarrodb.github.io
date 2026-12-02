import { defineCommand, type CommandDef } from "riteshjs"
import { checkName, GUEST } from "./identity"
import type { Post } from "./posts"
import { THEME_NAMES, isThemeName, type ThemeName } from "./themes"

export interface Host {
  user(): string
  /** Saves the user and restarts the shell under that name once the command returns. */
  switchUser(user: string): void
  theme(): ThemeName
  setTheme(name: ThemeName): void
}

export function commands(host: Host, posts: Post[]): CommandDef[] {
  return [
    defineCommand({
      name: "login",
      summary: "pick a name so the shell remembers you",
      usage: "login <name>",
      run: async (p) => {
        const name = p.args[0]
        if (!name) {
          await p.err("login: usage: login <name>\n")
          return 2
        }
        const check = checkName(name)
        if (!check.ok) {
          await p.err(check.reason === "reserved"
            ? `login: ${name}? nice try.\n`
            : "login: names are a lowercase letter, then up to 15 of a-z 0-9 _ -\n")
          return 1
        }
        if (name === host.user()) {
          await p.out(`already ${name}\n`)
          return 0
        }
        await p.out(`logging in as ${name}\n`)
        host.switchUser(name)
        return 0
      },
    }),
    defineCommand({
      name: "logout",
      summary: "go back to guest",
      usage: "logout",
      run: async (p) => {
        if (host.user() === GUEST) {
          await p.out("already guest\n")
          return 0
        }
        await p.out("bye\n")
        host.switchUser(GUEST)
        return 0
      },
    }),
    defineCommand({
      name: "posts",
      summary: "list posts, newest first",
      usage: "posts",
      run: async (p) => {
        if (posts.length === 0) {
          await p.out("nothing yet\n")
          return 0
        }
        for (const post of posts) await p.out(`${post.date}  ${post.title}  ~/posts/${post.file}\n`)
        return 0
      },
    }),
    defineCommand({
      name: "theme",
      summary: "show or switch the terminal theme",
      usage: `theme [${THEME_NAMES.join("|")}]`,
      run: async (p) => {
        const name = p.args[0]
        if (!name) {
          for (const n of THEME_NAMES) await p.out(`${n === host.theme() ? "* " : "  "}${n}\n`)
          return 0
        }
        if (!isThemeName(name)) {
          await p.err(`theme: no theme ${name}; try ${THEME_NAMES.join(", ")}\n`)
          return 1
        }
        host.setTheme(name)
        return 0
      },
    }),
  ]
}
