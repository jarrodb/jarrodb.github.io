// Copies riteshjs-nvim's assets to public/nvim/. Run before dev and build; the
// copy is not committed. public/isolate.js stays the site's own: workers already
// registered at that URL keep leaving /ritesh/ alone.
import { cpSync, rmSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const require = createRequire(import.meta.url)
const assets = join(dirname(require.resolve("riteshjs-nvim/package.json")), "assets")
const pub = fileURLToPath(new URL("../public/", import.meta.url))

rmSync(join(pub, "nvim"), { recursive: true, force: true })
cpSync(assets, join(pub, "nvim"), { recursive: true })
rmSync(join(pub, "nvim", "isolate.js"))
