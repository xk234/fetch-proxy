/* Compatibility boundary for origin and cookie partitioning.
 * Native upstream fetch is kept deliberately minimal: browser-generated
 * navigation headers (especially Range/client hints) must not be replayed as
 * author-controlled CORS request headers. This avoids avoidable preflights.
 * It does not bypass the upstream's CORS response policy.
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
    if (!isDocument) out.delete("Cross-Origin-Resource-Policy");
    return out;
  };

  X.buildUpstreamRequest = (request, target) => {
    const source = new URL(request.url), base = new URL(target);
    const relative = source.pathname.replace(/^\/+/, "");
    const upstream = new URL(relative + source.search, base);

    // Intentionally do not forward browser-generated request headers.
    // A plain GET/HEAD with no author headers should not require preflight.
    const headers = new Headers();
    const init = {
      method: request.method,
      headers,
      mode: "cors",
      credentials: "omit",
      redirect: "follow",
      cache: request.cache === "only-if-cached" ? "default" : request.cache
    };

    // Preserve simple form submissions only. Unsupported content types are
    // omitted rather than causing an OPTIONS preflight.
    if (request.method !== "GET" && request.method !== "HEAD") {
      const type = request.headers.get("content-type") || "";
      if (/^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)(?:\s*;|$)/i.test(type)) {
        headers.set("content-type", type);
      }
      init.body = request.body;
      if (init.body) init.duplex = "half";
    }
    return new Request(upstream.href, init);
  };
})();
