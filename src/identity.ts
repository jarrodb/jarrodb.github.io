// A visitor's chosen name and visit record, kept in the browser. A nickname, not authentication.

export const GUEST = "guest"
const KEY = "jarrod.md:identity"
const NAME = /^[a-z][a-z0-9_-]{0,15}$/
const RESERVED = new Set(["root", "jarrod", "admin"])

export interface Visits {
  first: number
  last: number
  count: number
}

export interface Identity {
  user: string
  users: Record<string, Visits>
}

export interface KeyValue {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type NameCheck = { ok: true } | { ok: false; reason: "invalid" | "reserved" }

export function checkName(name: string): NameCheck {
  if (!NAME.test(name)) return { ok: false, reason: "invalid" }
  if (RESERVED.has(name)) return { ok: false, reason: "reserved" }
  return { ok: true }
}

function isVisits(v: unknown): v is Visits {
  if (typeof v !== "object" || v === null) return false
  const r = v as Record<string, unknown>
  return typeof r.first === "number" && typeof r.last === "number" && typeof r.count === "number"
}

export function load(store: KeyValue | undefined): Identity {
  const fresh: Identity = { user: GUEST, users: {} }
  if (!store) return fresh
  let raw: string | null
  try {
    raw = store.getItem(KEY)
  } catch {
    return fresh
  }
  if (!raw) return fresh
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== "object" || parsed === null) return fresh
    const r = parsed as Record<string, unknown>
    const users: Record<string, Visits> = {}
    if (typeof r.users === "object" && r.users !== null) {
      for (const [name, v] of Object.entries(r.users)) {
        if ((name === GUEST || checkName(name).ok) && isVisits(v)) users[name] = v
      }
    }
    const user = typeof r.user === "string" && (r.user === GUEST || checkName(r.user).ok) ? r.user : GUEST
    return { user, users }
  } catch {
    return fresh
  }
}

export function save(store: KeyValue | undefined, id: Identity): void {
  try {
    store?.setItem(KEY, JSON.stringify(id))
  } catch {
    // Storage blocked or full: the session still works, it just will not be remembered.
  }
}

/** Records a visit for the current user. Returns the identity and the visit before this one, if any. */
export function visit(id: Identity, now: number): { id: Identity; previous: Visits | undefined } {
  const previous = Object.hasOwn(id.users, id.user) ? id.users[id.user] : undefined
  const next: Visits = previous
    ? { first: previous.first, last: now, count: previous.count + 1 }
    : { first: now, last: now, count: 1 }
  return { id: { user: id.user, users: { ...id.users, [id.user]: next } }, previous }
}

export function switchUser(id: Identity, user: string): Identity {
  return { user, users: id.users }
}

export function ago(from: number, now: number): string {
  const s = Math.max(0, Math.round((now - from) / 1000))
  const units: Array<[number, string]> = [
    [86400 * 365, "year"],
    [86400 * 30, "month"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ]
  for (const [size, unit] of units) {
    const n = Math.floor(s / size)
    if (n >= 1) return `${n} ${unit}${n === 1 ? "" : "s"} ago`
  }
  return "just now"
}
