/* XK static proxy — modular Service Worker entry point.
 * Static-only deployment. Document rewriting is intentionally not enabled.
 */
importScripts(
  "/xk/sw/config.js",
  "/xk/sw/storage.js",
  "/xk/sw/scramjet-state.js",
  "/xk/sw/codec.js",
  "/xk/sw/routes.js",
  "/xk/sw/compat.js",
  "/xk/sw/fetch.js",
  "/xk/sw/lifecycle.js"
);

const X = self.XKSW;

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await X.ensureScramjetDB();
    await X.claimClients();
    console.info("[XK SW] active", X.VERSION, "scope:", self.registration.scope,
      "default sticky:", (await X.getStickyTarget()) || "(none)",
      "Scramjet DB:", X.SCRAMJET_DB_NAME);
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
      await X.setStickyTargetForEvent(event, route.target);
      console.info("[XK SW] sticky target selected", {
        kind: route.kind, target: route.target,
        clientId: event.clientId || null, resultingClientId: event.resultingClientId || null
      });
      // Redirect to a clean root while keeping the selected target attached
      // to this browsing context, not every other open tab.
      return Response.redirect(new URL("/", self.location.origin).href, 302);
    })());
    return;
  }

  event.respondWith((async () => {
    const stickyTarget = await X.resolveStickyTarget(event);
    if (!stickyTarget) return X.isNavigation(request) ? X.shellResponse(request) : fetch(request);
    try {
      return await X.fetchTarget(request, stickyTarget);
    } catch (error) {
      console.error("[XK SW] upstream fetch failed", {
        error, target: stickyTarget, clientId: event.clientId || null,
        resultingClientId: event.resultingClientId || null
      });
      return new Response(
        "Static proxy fetch failed: " + (error?.message || String(error)) +
        "\n\nThis mode uses native Service Worker fetch. It cannot bypass upstream CORS; Scramjet document rewriting and transport are intentionally not enabled yet.",
        { status: 502, headers: {
          "Content-Type": "text/plain;charset=utf-8",
          "Cache-Control": "no-store",
          "X-XK-Proxy-Error": "native-fetch"
        }}
      );
    }
  })());
});
