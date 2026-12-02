import { describe, expect, it } from "vitest"
import { nvimKey } from "./keys"

const k = (key: string, mods: Partial<Record<"ctrlKey" | "altKey" | "shiftKey" | "metaKey", boolean>> = {}) =>
  nvimKey({ key, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...mods })

describe("nvimKey", () => {
  it.each([
    ["a", {}, "a"],
    ["A", { shiftKey: true }, "A"],
    [" ", {}, " "],
    ["<", { shiftKey: true }, "<lt>"],
    ["Escape", {}, "<Esc>"],
    ["Enter", {}, "<CR>"],
    ["Backspace", {}, "<BS>"],
    ["Tab", { shiftKey: true }, "<S-Tab>"],
    ["ArrowUp", { ctrlKey: true }, "<C-Up>"],
    ["F5", {}, "<F5>"],
    ["r", { ctrlKey: true }, "<C-r>"],
    ["w", { altKey: true }, "<M-w>"],
    [" ", { ctrlKey: true }, "<C-Space>"],
    ["@", { ctrlKey: true, altKey: true }, "@"],
    ["é", {}, "é"],
  ] as const)("%s %o is %s", (key, mods, want) => {
    expect(k(key, mods)).toBe(want)
  })

  it.each([
    ["Shift", {}],
    ["Control", { ctrlKey: true }],
    ["Dead", {}],
    ["v", { metaKey: true }],
    ["V", { ctrlKey: true, shiftKey: true }],
  ] as const)("leaves %s %o to the browser", (key, mods) => {
    expect(k(key, mods)).toBeUndefined()
  })
})
