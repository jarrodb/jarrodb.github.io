# nvim

Neovim's official `wasm32-emscripten` build from the neovim nightly release
(`nvim-wasm-emscripten.zip`, NVIM v0.13.0-dev-2236+g5c93b989db). `nvim.js`,
`nvim.wasm`, and `nvim.data` are unmodified. `worker.js` is adapted from
`neovim/src/wasm/nvim-worker.js`. Neovim's license is in `LICENSE.txt`.

To update: download a newer `nvim-wasm-emscripten.zip`, replace the three
files, and check `worker.js` against upstream `src/wasm/nvim-worker.js`.

Saving: the editor gets a copy of the user's home tree at startup. Writes go
through `BufWriteCmd` to the page, which writes the shell's filesystem and
keeps the file in localStorage per user (`src/saved.ts`); the shell lays saved
files over the site files when it starts.

Known limits: no tree-sitter parsers in the build (legacy syntax only), no
other plugins or LSP, shell-side writes (`echo > file`) are not kept across
reloads, and the first `nvim` in a tab reloads the page once, which drops any
shell-side file edits made before it.
