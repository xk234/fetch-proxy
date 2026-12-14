/* XK static proxy Service Worker configuration. Classic script; loaded with importScripts(). */
self.XKSW = self.XKSW || {};
Object.assign(self.XKSW, {
  VERSION: "xk-static-3.0.1",
  DB_NAME: "xk-fetch-proxy",
  DB_VERSION: 3,
  DB_STORE: "state",
  CONTROL_PATHS: new Set(["/sw.js", "/proxy-client.js", "/manifest.webmanifest", "/favicon.ico"]),
  ROUTE_PREFIXES: { user: "/:u/", url: "/:/", codec: "/:x/", legacy: "/:xc/" },
  COOKIE_STORE_KEY: "target-cookies"
});
