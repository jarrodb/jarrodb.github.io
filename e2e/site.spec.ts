import { expect, test, type Page } from "@playwright/test"

// xterm renders rows as DOM text with the default renderer.
const screen = (page: Page) => page.locator("#term .xterm-rows")

async function type(page: Page, line: string) {
  await page.locator("#term").click()
  await page.keyboard.type(line)
  await page.keyboard.press("Enter")
}

test("boots to a prompt with the motd", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("hi. this is jarrod's terminal.")
  await expect(screen(page)).toContainText("guest@jarrod.md")
})

test("posts lists the greeting and cat reads it", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "posts")
  await expect(screen(page)).toContainText("2025-01-19  Greeting")
  await type(page, "cat posts/2025-01-19-greeting.md")
  await expect(screen(page)).toContainText("sup")
})

test("login is remembered across a reload, with its own history", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "login sam")
  await expect(page.locator("#who")).toHaveText("sam@jarrod.md")
  await expect(screen(page)).toContainText("hi sam. first time under this name.")
  await type(page, "echo remembered")
  await page.reload()
  await expect(screen(page)).toContainText("welcome back, sam.")
  await expect(page.locator("#who")).toHaveText("sam@jarrod.md")
  await page.locator("#term").click()
  await page.keyboard.press("ArrowUp")
  await expect(screen(page)).toContainText("echo remembered")
})

test("status line shortcuts work from any directory", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "cd posts")
  await page.getByRole("button", { name: "about" }).click()
  await expect(screen(page)).toContainText("I build voice and network software")
})

test("reserved names are refused", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "login root")
  await expect(screen(page)).toContainText("nice try")
  await expect(page.locator("#who")).toHaveText("guest@jarrod.md")
})

test("theme switches the chrome and is remembered", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "theme paper")
  await expect(page.locator("#theme-name")).toHaveText("paper")
  await page.reload()
  await expect(page.locator("#theme-name")).toHaveText("paper")
})

test("snake takes the screen, steers, and gives the prompt back", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "snake")
  await expect(screen(page)).toContainText("score 0")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("q")
  await expect(screen(page)).toContainText("snake: score")
  // Game keys never reach the line editor.
  await page.keyboard.type("echo ok")
  await page.keyboard.press("Enter")
  await expect(screen(page)).toContainText("% echo ok")
  await expect(screen(page)).not.toContainText("qecho")
})

test("snake pauses when the window gets too small", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 })
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "snake")
  await expect(screen(page)).toContainText("score 0")
  await page.setViewportSize({ width: 1100, height: 260 })
  await expect(screen(page)).toContainText("window too small")
  await page.keyboard.press("q")
  await expect(screen(page)).toContainText("snake: score 0")
})

test("netris plays against the bot and gives the prompt back", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 760 })
  await page.addInitScript(() => {
    localStorage.setItem("jarrod.md:best:guest:slab-wins", "3")
  })
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "netris hard")
  await expect(screen(page)).toContainText("you vs bot (hard)")
  await expect(screen(page)).toContainText("space  hard drop")
  await page.keyboard.press("?")
  await expect(screen(page)).toContainText("? shows keys")
  await expect(screen(page)).not.toContainText("space  hard drop")
  await page.keyboard.press("?")
  await expect(screen(page)).toContainText("space  hard drop")
  for (let i = 0; i < 5; i++) await page.keyboard.press(" ")
  await expect(screen(page)).toContainText("lines 0")
  await page.keyboard.press("q")
  await expect(screen(page)).toContainText("netris: 0 lines, 3 wins")
})

test("netris rejects unknown levels", async ({ page }) => {
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "netris constructor")
  await expect(screen(page)).toContainText("netris: usage: netris [easy|normal|hard]")
})

test("vim reloads once for isolation, opens a site file in neovim, and :q! returns", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "service worker isolation is checked in chromium")
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1100, height: 760 })
  await page.goto("/")
  await expect(screen(page)).toContainText("guest@jarrod.md")
  await type(page, "cd projects")
  await type(page, "vim ../about.md")
  await expect(screen(page)).toContainText("[markdown]", { timeout: 60_000 })
  expect(await page.evaluate(() => globalThis.crossOriginIsolated)).toBe(true)
  await expect(screen(page)).toContainText("I build voice and network software")
  await page.keyboard.type(":pwd")
  await page.keyboard.press("Enter")
  await expect(screen(page)).toContainText("/home/guest/projects")
  await page.keyboard.type("ggdd")
  await expect(screen(page)).toContainText("about.md [+]")
  await page.keyboard.type(":q!")
  await page.keyboard.press("Enter")
  await expect(screen(page)).toContainText("hi. this is jarrod's terminal.")
  await expect(screen(page)).not.toContainText("[markdown]")
})
