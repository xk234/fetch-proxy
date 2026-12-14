/* Compatibility boundary for origin and cookie partitioning.
 * Keep upstream requests CORS-simple wherever possible. Copying every browser
 * request header can force an OPTIONS preflight that static hosts may not
 * implement, even when their ordinary GET responses allow cross-origin reads.
 * Full Scramjet semantics still require a separate transport/runtime.
 */
(() => {
  const X = self.XKSW;
  X.targetMetadata = target => {
    const url = new URL(target);
    return {
      origin: url.origin,
      hostname: url.hostname,
      protocol: url.protocol,
      href: url.href,
      cookiePartition: url.origin
    };
  };
  X.applyProxyResponseHeaders = (headers, target, isDocument) => {
    const out = new Headers(headers);
    const meta = X.targetMetadata(target);
    out.set("X-XK-Proxy-Version", X.VERSION);
    out.set("X-XK-Target-Origin", meta.origin);
    out.set("X-XK-Virtual-Host", meta.hostname);
    out.set("Cross-Origin-Opener-Policy", "same-origin");
    out.set("Cross-Origin-Embedder-Policy", "credentialless");
    out.set("Origin-Agent-Cluster", "?1");
    // Do not force CORP:same-origin: it would break cross-origin assets/frames.
    if (!isDocument) out.delete("Cross-Origin-Resource-Policy");
    return out;
  };

  const SAFE_CONTENT_TYPES = /^(application\\/(?:x-www-form-urlencoded|multipart\\/form-data|text\\/plain)|text\\/plain)(?:\\s*;|$)/i;
  const SAFE_LANGUAGE_VALUE = /^[0-9A-Za-z *,\\-.;=]*$/;

  function copyIfSafe(source, destination, name) {
    const value = source.get(name);
    if (value == null) return;
    if (name === "content-type" && !SAFE_CONTENT_TYPES.test(value)) return;
    if ((name === "accept-language" || name === "content-language") && !SAFE_LANGUAGE_VALUE.test(value)) return;
    destination.set(name, value);
  }

  X.buildUpstreamRequest = (request, target) => {
    const source = new URL(request.url), base = new URL(target);
    const relative = source.pathname.replace(/^\\/+/, "");
    const upstream = new URL(relative + source.search, base);

    // Do not clone all incoming headers. Headers such as X-Requested-With,
    // Authorization, Origin, and browser client hints can trigger preflight
    // or cannot be forwarded by a service worker. The browser supplies its
    // own Origin/Sec-Fetch headers for this CORS request.
    const headers = new Headers();
    for (const name of ["accept", "accept-language", "content-language", "content-type"]) {
      copyIfSafe(request.headers, headers, name);
    }
    const range = request.headers.get("range");
    if (range && /^bytes=\\d+-\\d*$/.test(range)) headers.set("range", range);

    const init = {
      method: request.method, headers, mode: "cors", credentials: "omit",
      redirect: "follow", cache: request.cache === "only-if-cached" ? "default" : request.cache,
      referrerPolicy: request.referrerPolicy
    };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;
    if (init.body) init.duplex = "half";
    return new Request(upstream.href, init);
  };
})();
