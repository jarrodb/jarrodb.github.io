import { describe, expect, it } from "vitest"
import { filesystem, motd } from "./site"

describe("filesystem", () => {
  it("puts content under the user's home", () => {
    const fs = filesystem("sam", "about\n", [{ file: "2025-01-19-greeting.md", date: "2025-01-19", slug: "greeting", title: "Greeting", body: "sup\n" }])
    expect(fs.files["/home/sam/about.md"]).toBe("about\n")
    expect(fs.files["/home/sam/posts/2025-01-19-greeting.md"]).toBe("sup\n")
    expect(fs.files["/home/sam/contact"]).toContain("https://github.com/jarrodb")
    expect(fs.inodes["/home/sam/projects/ritesh"]).toEqual({ type: "action", action: { open: "https://github.com/jarrodb/ritesh" } })
  })
})

describe("motd", () => {
  // eslint-disable-next-line no-control-regex -- strips SGR escapes
  const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "")
  it.each([
    ["guest", undefined, "hi. this is jarrod's terminal."],
    ["sam", undefined, "hi sam. first time under this name."],
    ["guest", { first: 0, last: 0, count: 1 }, "welcome back. last here 2 days ago, visit 2."],
    ["sam", { first: 0, last: 0, count: 6 }, "welcome back, sam. last here 2 days ago, visit 7."],
  ])("%s %j", (user, previous, want) => {
    expect(strip(motd(user, previous, 2 * 86400 * 1000))).toContain(want)
  })

  it("fits a phone", () => {
    for (const line of strip(motd("guest", undefined, 0)).split("\n")) expect(line.length).toBeLessThanOrEqual(42)
  })
})
