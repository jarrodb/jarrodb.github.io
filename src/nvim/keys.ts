// Browser key events to Neovim's key notation for nvim_input.

const NAMED: Record<string, string> = {
  Backspace: "BS",
  Enter: "CR",
  Escape: "Esc",
  Tab: "Tab",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  Delete: "Del",
  Insert: "Insert",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
}
for (let i = 1; i <= 12; i++) NAMED[`F${i}`] = `F${i}`

type KeyLike = Pick<KeyboardEvent, "key" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey">

/** The nvim_input string for a keydown, or undefined to leave it to the browser. */
export function nvimKey(e: KeyLike): string | undefined {
  // Cmd shortcuts (copy, paste, tabs) and Ctrl+Shift+V paste stay with the browser.
  if (e.metaKey) return undefined
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "v") return undefined
  const named = NAMED[e.key]
  if (named) {
    const mods = (e.ctrlKey ? "C-" : "") + (e.altKey ? "M-" : "") + (e.shiftKey ? "S-" : "")
    return `<${mods}${named}>`
  }
  // One character, whatever its UTF-16 length; names like "Shift" are longer.
  if (Array.from(e.key).length !== 1) return undefined
  // AltGr arrives as Ctrl+Alt with the composed character; send the character.
  if (e.ctrlKey && e.altKey) return e.key === "<" ? "<lt>" : e.key
  const ch = e.key === "<" ? "lt" : e.key === " " ? "Space" : e.key
  const mods = (e.ctrlKey ? "C-" : "") + (e.altKey ? "M-" : "")
  if (!mods) return ch === "lt" ? "<lt>" : ch === "Space" ? " " : ch
  return `<${mods}${ch}>`
}

/** Sends every key and paste on el to Neovim before xterm sees it. Returns a release function. */
export function captureNvim(el: HTMLElement, onKey: (k: string) => void, onPaste: (text: string) => void): () => void {
  const down = (e: KeyboardEvent) => {
    const k = nvimKey(e)
    if (k === undefined) return
    e.preventDefault()
    e.stopPropagation()
    onKey(k)
  }
  const paste = (e: ClipboardEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const text = e.clipboardData?.getData("text/plain")
    if (text) onPaste(text)
  }
  // Text that arrives without a usable keydown: mobile keyboards and IME commits.
  const text = (data: string | null) => { if (data) onKey(data.replace(/</g, "<lt>")) }
  const beforeInput = (e: InputEvent) => {
    if (e.inputType !== "insertText") return
    e.preventDefault()
    e.stopPropagation()
    text(e.data)
  }
  const compositionEnd = (e: CompositionEvent) => {
    e.stopPropagation()
    text(e.data)
  }
  const swallow = (e: Event) => { e.stopPropagation() }
  const events: Array<[string, EventListener]> = [
    ["keydown", down as EventListener],
    ["paste", paste as EventListener],
    ["beforeinput", beforeInput as EventListener],
    ["compositionend", compositionEnd as EventListener],
    ["input", swallow],
    ["compositionstart", swallow],
    ["compositionupdate", swallow],
  ]
  for (const [type, fn] of events) el.addEventListener(type, fn, true)
  return () => {
    for (const [type, fn] of events) el.removeEventListener(type, fn, true)
  }
}
