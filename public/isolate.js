// Adds COOP/COEP to this site's responses so the page is cross-origin isolated
// and can use SharedArrayBuffer (nvim needs it). GitHub Pages cannot set
// headers. /ritesh/ loads fonts and scripts from other origins, so its pages
// are left alone.
self.addEventListener("install", () => { self.skipWaiting() })
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()) })
self.addEventListener("fetch", (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== "GET" || url.origin !== self.location.origin) return
  if (url.pathname.startsWith("/ritesh")) return
  if (req.cache === "only-if-cached" && req.mode !== "same-origin") return
  e.respondWith(fetch(req).then((res) => {
    if (res.status === 0) return res
    const headers = new Headers(res.headers)
    headers.set("Cross-Origin-Opener-Policy", "same-origin")
    headers.set("Cross-Origin-Embedder-Policy", "require-corp")
    headers.set("Cross-Origin-Resource-Policy", "same-origin")
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
  }))
})
