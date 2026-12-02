import { describe, expect, it } from "vitest"
import { keyName, swipeName } from "./keys"

const k = (key: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) =>
  ({ key, ctrlKey: false, metaKey: false, altKey: false, ...mods })

describe("keyName", () => {
  it.each([
    [k("ArrowUp"), "ArrowUp"],
    [k("W"), "w"],
    [k(" "), " "],
    [k("c", { ctrlKey: true }), "C-c"],
    [k("r", { metaKey: true }), undefined],
    [k("x", { altKey: true }), undefined],
  ])("%j", (e, want) => {
    expect(keyName(e)).toBe(want)
  })
})

describe("swipeName", () => {
  it.each([
    [5, 5, undefined],
    [60, 10, "ArrowRight"],
    [-60, 10, "ArrowLeft"],
    [10, 60, "ArrowDown"],
    [10, -60, "ArrowUp"],
  ])("%d,%d", (dx, dy, want) => {
    expect(swipeName(dx, dy)).toBe(want)
  })
})
