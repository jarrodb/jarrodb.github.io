import { describe, expect, it } from "vitest"
import { parsePosts } from "./posts"

describe("parsePosts", () => {
  it("sorts newest first, takes the title from the first heading, skips bad names", () => {
    const posts = parsePosts({
      "../posts/2025-01-19-greeting.md": "# Greeting\n\nsup\n",
      "../posts/2026-03-02-no-title.md": "just text\n",
      "../posts/notes.md": "# skipped\n",
      "../posts/2026-03-02-Upper.md": "# skipped\n",
    })
    expect(posts.map((p) => [p.date, p.slug, p.title])).toEqual([
      ["2026-03-02", "no-title", "no-title"],
      ["2025-01-19", "greeting", "Greeting"],
    ])
    expect(posts[1]?.file).toBe("2025-01-19-greeting.md")
  })
})
