import { describe, expect, it } from "vitest"
import { ago, checkName, GUEST, load, save, switchUser, visit, type KeyValue } from "./identity"

function memory(initial?: string): KeyValue & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set("jarrod.md:identity", initial)
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v) } }
}

const throwing: KeyValue = {
  getItem: () => { throw new Error("blocked") },
  setItem: () => { throw new Error("blocked") },
}

describe("checkName", () => {
  it.each([
    ["sam", { ok: true }],
    ["a", { ok: true }],
    ["sam_2-x", { ok: true }],
    ["Sam", { ok: false, reason: "invalid" }],
    ["2sam", { ok: false, reason: "invalid" }],
    ["", { ok: false, reason: "invalid" }],
    ["a".repeat(17), { ok: false, reason: "invalid" }],
    ["sam smith", { ok: false, reason: "invalid" }],
    ["root", { ok: false, reason: "reserved" }],
    ["jarrod", { ok: false, reason: "reserved" }],
  ])("%s", (name, want) => {
    expect(checkName(name)).toEqual(want)
  })
})

describe("load", () => {
  it.each([
    ["no storage", undefined],
    ["empty", memory()],
    ["corrupt json", memory("{not json")],
    ["wrong shape", memory("[1,2]")],
    ["blocked", throwing],
  ])("falls back to guest: %s", (_, store) => {
    expect(load(store)).toEqual({ user: GUEST, users: {} })
  })

  it("drops invalid names and records", () => {
    const store = memory(JSON.stringify({
      user: "Bad Name",
      users: { sam: { first: 1, last: 2, count: 3 }, root: { first: 1, last: 1, count: 1 }, kim: { first: "x" } },
    }))
    expect(load(store)).toEqual({ user: GUEST, users: { sam: { first: 1, last: 2, count: 3 } } })
  })

  it("round-trips through save", () => {
    const store = memory()
    const id = visit(switchUser(load(store), "sam"), 100).id
    save(store, id)
    expect(load(store)).toEqual(id)
  })

  it("save swallows blocked storage", () => {
    expect(() => { save(throwing, { user: GUEST, users: {} }) }).not.toThrow()
  })
})

describe("visit", () => {
  it("starts a record, then counts", () => {
    const first = visit({ user: "sam", users: {} }, 100)
    expect(first.previous).toBeUndefined()
    expect(first.id.users.sam).toEqual({ first: 100, last: 100, count: 1 })
    const second = visit(first.id, 200)
    expect(second.previous).toEqual({ first: 100, last: 100, count: 1 })
    expect(second.id.users.sam).toEqual({ first: 100, last: 200, count: 2 })
  })

  it.each(["constructor", "tostring", "valueof"])("treats %s as a new user", (user) => {
    const v = visit({ user, users: {} }, 100)
    expect(v.previous).toBeUndefined()
    expect(v.id.users[user]).toEqual({ first: 100, last: 100, count: 1 })
  })

  it("keeps other users", () => {
    const id = visit({ user: "sam", users: { kim: { first: 1, last: 1, count: 1 } } }, 5).id
    expect(Object.keys(id.users).sort()).toEqual(["kim", "sam"])
  })
})

describe("ago", () => {
  it.each([
    [0, "just now"],
    [59, "just now"],
    [60, "1 minute ago"],
    [7200, "2 hours ago"],
    [86400 * 3, "3 days ago"],
    [86400 * 400, "1 year ago"],
  ])("%ds", (s, want) => {
    expect(ago(0, s * 1000)).toBe(want)
  })
})
