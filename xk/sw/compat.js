/* Compatibility boundary for origin and cookie partitioning.
 * Full Scramjet semantics require the Scramjet worker + Bare transport path.
 * Native ServiceWorker fetch cannot read Set-Cookie or set Cookie, so this
 * module deliberately does not claim to emulate document.cookie.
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
  X.buildUpstreamRequest = (request, target) => {
    const source = new URL(request.url), base = new URL(target);
    const relative = source.pathname.replace(/^\/+/, "");
    const upstream = new URL(relative + source.search, base);
    const headers = new Headers(request.headers);
    for (const name of ["host", "cookie", "origin", "referer", "content-length", "connection"]) headers.delete(name);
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
