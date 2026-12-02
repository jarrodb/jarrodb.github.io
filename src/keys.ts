// Page-level key capture for full-screen games. riteshjs 0.3 gives commands no
// key-at-a-time input; this stands in until ritesh's rich tty lands.

const SWIPE = 24

/** Normalizes a keydown into the names games use: "ArrowUp", "q", " ", "Escape", "C-c". */
export function keyName(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">): string | undefined {
  if (e.ctrlKey && e.key.toLowerCase() === "c") return "C-c"
  if (e.ctrlKey || e.metaKey || e.altKey) return undefined
  return e.key.length === 1 ? e.key.toLowerCase() : e.key
}

/** A short touch is "tap"; a longer one is the arrow key in its direction. */
export function swipeName(dx: number, dy: number): string {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return "tap"
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "ArrowRight" : "ArrowLeft"
  return dy > 0 ? "ArrowDown" : "ArrowUp"
}

/** Captures keys and swipes on el before xterm sees them. Returns a function that releases them. */
export function captureKeys(el: HTMLElement, onKey: (key: string) => void): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    const name = keyName(e)
    if (name === undefined) return
    e.preventDefault()
    e.stopPropagation()
    onKey(name)
  }
  let start: { x: number; y: number } | undefined
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0]
    if (t) start = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0]
    if (!start || !t) return
    const name = swipeName(t.clientX - start.x, t.clientY - start.y)
    start = undefined
    onKey(name)
  }
  const onTouchMove = (e: TouchEvent) => { e.preventDefault() }
  el.addEventListener("keydown", onKeyDown, { capture: true })
  el.addEventListener("touchstart", onTouchStart, { passive: true })
  el.addEventListener("touchmove", onTouchMove, { passive: false })
  el.addEventListener("touchend", onTouchEnd)
  return () => {
    el.removeEventListener("keydown", onKeyDown, { capture: true })
    el.removeEventListener("touchstart", onTouchStart)
    el.removeEventListener("touchmove", onTouchMove)
    el.removeEventListener("touchend", onTouchEnd)
  }
}
