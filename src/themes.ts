import { themes, type Theme } from "riteshjs"

// signal: carbon with a vermilion accent. ANSI colors come from brass, whose
// background has the same lightness, so every color keeps its 4.5:1 contrast.
const signal: Theme = {
  ...themes.brass,
  background: "#141211",
  foreground: "#ebe3dc",
  cursor: "#f0603a",
  cursorAccent: "#141211",
  selectionBackground: "#3e2a22",
  black: "#27221f",
  brightBlack: "#968b83",
}

// dracula: the owner's nvim palette (Mofiqul/dracula.nvim with local colors),
// matching herdr and ghostty.
const dracula: Theme = {
  background: "#282a36",
  foreground: "#f8f8f2",
  cursor: "#f8f8f2",
  cursorAccent: "#282a36",
  selectionBackground: "#3e4452",
  black: "#21222c",
  red: "#ff5555",
  green: "#50fa7b",
  yellow: "#f1fa8c",
  blue: "#bd93f9",
  magenta: "#e48cc1",
  cyan: "#8be9fd",
  white: "#f8f8f2",
  brightBlack: "#6272a4",
  brightRed: "#ff6e6e",
  brightGreen: "#69ff94",
  brightYellow: "#ffffa5",
  brightBlue: "#d6acff",
  brightMagenta: "#e48cc1",
  brightCyan: "#c69aff",
  brightWhite: "#ffffff",
}

// Page chrome per theme. bar-fg reads at 4.5:1 on bar; on-accent at 4.5:1 on accent.
export interface Chrome {
  bg: string
  bar: string
  barFg: string
  rule: string
  accent: string
  onAccent: string
  scheme: "dark" | "light"
}

export const THEMES = {
  dracula: { term: dracula, chrome: { bg: "#282a36", bar: "#1e2029", barFg: "#b6b9cc", rule: "#2d2f3d", accent: "#bd93f9", onAccent: "#1e2029", scheme: "dark" } },
  signal: { term: signal, chrome: { bg: "#141211", bar: "#1c1917", barFg: "#b8ada5", rule: "#2e2825", accent: "#f0603a", onAccent: "#141211", scheme: "dark" } },
  brass: { term: themes.brass, chrome: { bg: "#17150f", bar: "#1f1c15", barFg: "#b5ab95", rule: "#2e2a20", accent: "#e0ac4c", onAccent: "#17150f", scheme: "dark" } },
  tide: { term: themes.tide, chrome: { bg: "#0e1417", bar: "#141c20", barFg: "#9fb0b5", rule: "#22303a", accent: "#63c1c9", onAccent: "#0e1417", scheme: "dark" } },
  dusk: { term: themes.dusk, chrome: { bg: "#15121b", bar: "#1c1824", barFg: "#aaa1b8", rule: "#2b2536", accent: "#b6a1e0", onAccent: "#15121b", scheme: "dark" } },
  paper: { term: themes.paper, chrome: { bg: "#f5eee3", bar: "#ebe2d5", barFg: "#5a4a40", rule: "#ddd1c2", accent: "#8a5a00", onAccent: "#f5eee3", scheme: "light" } },
} satisfies Record<string, { term: Theme; chrome: Chrome }>

export type ThemeName = keyof typeof THEMES
export const THEME_NAMES = Object.keys(THEMES) as ThemeName[]
export const DEFAULT_THEME: ThemeName = "dracula"

export function isThemeName(s: string | null | undefined): s is ThemeName {
  return s != null && Object.hasOwn(THEMES, s)
}
