// Files a visitor saved from the editor, kept in the browser per user and laid
// over the site files when the shell starts.

type Store = Pick<Storage, "getItem" | "setItem">

const key = (user: string) => `jarrod.md:files:${user}`

export function loadSaved(store: Store | undefined, user: string): Record<string, string> {
  try {
    const v: unknown = JSON.parse(store?.getItem(key(user)) ?? "{}")
    if (typeof v !== "object" || v === null || Array.isArray(v)) return {}
    const out: Record<string, string> = {}
    for (const [path, data] of Object.entries(v)) {
      if (path.startsWith("/") && typeof data === "string") out[path] = data
    }
    return out
  } catch {
    return {}
  }
}

export function forgetFile(store: Store | undefined, user: string, path: string): void {
  if (!store) return
  const all = loadSaved(store, user)
  if (!(path in all)) return
  const kept = Object.fromEntries(Object.entries(all).filter(([p]) => p !== path))
  try {
    store.setItem(key(user), JSON.stringify(kept))
  } catch {
    // stays saved
  }
}

/** Throws when the browser will not store it (no storage, or over quota). */
export function saveFile(store: Store | undefined, user: string, path: string, data: string): void {
  if (!store) throw new Error("this browser is not keeping files")
  const all = loadSaved(store, user)
  all[path] = data
  store.setItem(key(user), JSON.stringify(all))
}
