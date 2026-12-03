import { describe, expect, it } from "vitest"
import { forgetFile, loadSaved, saveFile } from "./saved"

function memory(): Storage {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    clear: () => { m.clear() },
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => { m.delete(k) },
    setItem: (k, v) => { m.set(k, v) },
  }
}

describe("saved files", () => {
  it("round-trips per user", () => {
    const s = memory()
    saveFile(s, "ada", "/home/ada/notes.md", "hi\n")
    saveFile(s, "ada", "/home/ada/about.md", "mine\n")
    saveFile(s, "bob", "/home/bob/x", "b")
    expect(loadSaved(s, "ada")).toEqual({ "/home/ada/notes.md": "hi\n", "/home/ada/about.md": "mine\n" })
    expect(loadSaved(s, "bob")).toEqual({ "/home/bob/x": "b" })
  })

  it("overwrites a path", () => {
    const s = memory()
    saveFile(s, "ada", "/home/ada/a", "1")
    saveFile(s, "ada", "/home/ada/a", "2")
    expect(loadSaved(s, "ada")).toEqual({ "/home/ada/a": "2" })
  })

  it("ignores junk and relative paths", () => {
    const s = memory()
    s.setItem("jarrod.md:files:ada", "not json")
    expect(loadSaved(s, "ada")).toEqual({})
    s.setItem("jarrod.md:files:ada", JSON.stringify({ "rel/path": "x", "/ok": "y", "/num": 1 }))
    expect(loadSaved(s, "ada")).toEqual({ "/ok": "y" })
  })

  it("throws without storage", () => {
    expect(() => { saveFile(undefined, "ada", "/a", "x") }).toThrow()
  })
})

describe("forgetFile", () => {
  it("drops one path and keeps the rest", () => {
    const m = new Map<string, string>()
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
    saveFile(s, "ada", "/home/ada/a", "1")
    saveFile(s, "ada", "/home/ada/b", "2")
    forgetFile(s, "ada", "/home/ada/a")
    expect(loadSaved(s, "ada")).toEqual({ "/home/ada/b": "2" })
  })
})
