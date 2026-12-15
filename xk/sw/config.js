/* DexX FetchProxy Service Worker configuration. */
self.XKSW=self.XKSW||{};
Object.assign(self.XKSW,{
 APP_NAME:"DexX FetchProxy",
 VERSION:"dexx-fetchproxy-4.9.35",
 DB_NAME:"xk-fetch-proxy",
 DB_VERSION:5,
 DB_STORE:"state",
 CONTROL_PATHS:new Set(["/sw.js","/proxy-client.js","/manifest.webmanifest"]),
 ROUTE_PREFIXES:{user:"/:u/",url:"/:/",codec:"/:x/",legacy:"/:xc/"},
 COOKIE_STORE_KEY:"target-cookies"
});