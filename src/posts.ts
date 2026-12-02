// Posts are markdown files named YYYY-MM-DD-slug.md. The first "# " line is the title.

export interface Post {
  file: string
  date: string
  slug: string
  title: string
  body: string
}

const FILE = /^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/

export function parsePosts(sources: Record<string, string>): Post[] {
  const posts: Post[] = []
  for (const [path, body] of Object.entries(sources)) {
    const file = path.slice(path.lastIndexOf("/") + 1)
    const m = FILE.exec(file)
    if (!m?.[1] || !m[2]) continue
    const heading = /^# (.+)$/m.exec(body)
    posts.push({ file, date: m[1], slug: m[2], title: heading?.[1]?.trim() ?? m[2], body })
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}
