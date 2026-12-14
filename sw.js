/* XK static proxy — modular Service Worker entry point.
 * All behavior lives under /xk/sw/*.js and is loaded as classic scripts.
 * No Pages Functions, Workers, or server-side proxy.
 */
importScripts(
  "/xk/sw/config.js",
  "/xk/sw/storage.js",
  "/xk/sw/codec.js",
  "/xk/sw/routes.js",
  "/xk/sw/compat.js",
  "/xk/sw/fetch.js",
  "/xk/sw/lifecycle.js"
);

const X = self.XKSW;
let stickyTarget = null;

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    stickyTarget = await X.getStickyTarget();
    await X.claimClients();
    console.info("[XK SW] active", X.VERSION, "scope:", self.registration.scope,
      "sticky:", stickyTarget || "(none)");
  })());
});

self.addEventListener("message", event => X.handleMessage(event));

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never proxy the SW, modules, client helper, or internal UI/reset routes.
  if (X.CONTROL_PATHS.has(url.pathname) || url.pathname.startsWith("/xk/sw/") ||
      url.pathname.startsWith("/__xk/")) return;
  if (url.pathname === "/" && (url.searchParams.has("xk.index") ||
      url.searchParams.has("xk.x.n"))) {
    event.respondWith(X.shellResponse(request));
    return;
  }

  let route;
  try { route = X.parseTargetRoute(url); }
  catch (error) {
    event.respondWith(new Response("Invalid proxy route: " + (error?.message || error), {
      status: 400, headers: { "Content-Type": "text/plain;charset=utf-8", "Cache-Control": "no-store" }
    }));
    return;
  }

  if (route) {
    event.respondWith((async () => {
      stickyTarget = route.target;
      await X.setStickyTarget(stickyTarget);
      console.info("[XK SW] sticky target selected", { kind: route.kind, target: stickyTarget });
      // A clean root is the sticky handle. The target never remains in the
      // visible address bar after selection.
      return Response.redirect(new URL("/", self.location.origin).href, 302);
    })());
    return;
  }

  if (stickyTarget) {
    event.respondWith(X.fetchTarget(request, stickyTarget).catch(error => {
      console.error("[XK SW] upstream fetch failed", error);
      return new Response(
        "Static proxy fetch failed: " + (error?.message || String(error)) +
        "\n\nThis mode uses native Service Worker fetch. It cannot bypass upstream CORS; use the Scramjet/Bare transport runtime for full cross-origin compatibility.",
        { status: 502, headers: {
          "Content-Type": "text/plain;charset=utf-8",
          "Cache-Control": "no-store",
          "X-XK-Proxy-Error": "native-fetch"
        }}
      );
    }));
    return;
  }

  // Isolate the local shell on first install too. The page reloads once after
  // registration so subsequent navigations are controlled by this worker.
  if (X.isNavigation(request)) event.respondWith(X.shellResponse(request));
});
