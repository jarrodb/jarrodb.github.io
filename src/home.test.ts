import { describe, expect, it } from "vitest"
import { fromLegacy, homeStore, legacyKey } from "./home"

function memory(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init))
  return { getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => { m.delete(k) }, m }
}

function kv() {
  const m = new Map<string, unknown>()
  return { get: (k: string) => Promise.resolve(m.get(k)), set: (k: string, v: unknown) => { m.set(k, v); return Promise.resolve() }, m }
}

describe("home store", () => {
  it("turns the old saves into a starting home, home paths only", () => {
    const legacy = memory({ [legacyKey("ada")]: JSON.stringify({ "/home/ada/notes.md": "hi\n", "/tmp/x": "no", "/home/ada/n": 3 }) })
    expect(fromLegacy(legacy, "ada", 5)).toEqual({
      version: 1, base: [],
      entries: [{ path: "/home/ada/notes.md", type: "file", content: "hi\n", mode: 0o644, uid: 1000, mtime: 5 }],
    })
    expect(fromLegacy(memory({ [legacyKey("ada")]: "{bad" }), "ada", 5)).toBeUndefined()
    expect(fromLegacy(memory(), "ada", 5)).toBeUndefined()
  })

  it("starts from the old saves, then drops them once the home is stored", async () => {
    const legacy = memory({ [legacyKey("ada")]: JSON.stringify({ "/home/ada/notes.md": "hi\n" }) })
    const store = homeStore(legacy, "ada", kv())
    const first = await store.get("k")
    expect(first).toMatchObject({ entries: [{ path: "/home/ada/notes.md" }] })
    await store.set("k", { version: 1, base: [], entries: [] })
    expect(legacy.m.has(legacyKey("ada"))).toBe(false)
    expect(await store.get("k")).toEqual({ version: 1, base: [], entries: [] })
  })
})
