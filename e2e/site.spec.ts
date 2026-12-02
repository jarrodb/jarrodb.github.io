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
