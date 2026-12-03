// Where a visitor's home is kept: riteshjs persists it through this store.
// The first time, files saved by the older editor-only save (one localStorage
// map per user) become the starting home; that map is removed once the home
// is stored.
import { createStore, get, set } from "idb-keyval"
import type { PersistStore, SavedHome } from "riteshjs"

type Legacy = Pick<Storage, "getItem" | "removeItem">
type Kv = { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<void> }

export const legacyKey = (user: string) => `jarrod.md:files:${user}`

/** The old saves as a home riteshjs can restore; only paths in home count. */
export function fromLegacy(legacy: Legacy | undefined, user: string, now: number): SavedHome | undefined {
  let v: unknown
  try {
    v = JSON.parse(legacy?.getItem(legacyKey(user)) ?? "null")
  } catch {
    return undefined
  }
  if (typeof v !== "object" || v === null || Array.isArray(v)) return undefined
  const home = `/home/${user}/`
  const entries = Object.entries(v)
    .filter((e): e is [string, string] => e[0].startsWith(home) && typeof e[1] === "string")
    .map(([path, content]) => ({ path, type: "file" as const, content, mode: 0o644, uid: 1000, mtime: now }))
  return entries.length > 0 ? { version: 1, base: [], entries } : undefined
}

function idb(): Kv {
  let store: ReturnType<typeof createStore> | undefined
  const open = () => (store ??= createStore("jarrod.md", "homes"))
  return { get: (key) => get(key, open()), set: (key, value) => set(key, value, open()) }
}

export function homeStore(legacy: Legacy | undefined, user: string, kv: Kv = idb()): PersistStore {
  return {
    get: async (key) => (await kv.get(key)) ?? fromLegacy(legacy, user, Date.now()),
    set: async (key, value) => {
      await kv.set(key, value)
      try {
        legacy?.removeItem(legacyKey(user))
      } catch {
        // left behind; the stored home wins from now on
      }
    },
  }
}
