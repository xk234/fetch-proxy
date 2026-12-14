/* Fetch routing and streaming response handling. */
(() => {
  const X = self.XKSW;
  X.isNavigation = request => request.mode === "navigate" || request.destination === "document";
  X.fetchTarget = async (request, target) => {
    const upstreamRequest = X.buildUpstreamRequest(request, target);
    const response = await fetch(upstreamRequest);
    const headers = new Headers(response.headers);
    // Native Fetch hides Set-Cookie; clear any visible cookie headers defensively.
    headers.delete("set-cookie");
    headers.delete("set-cookie2");
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("cross-origin-opener-policy");
    headers.delete("cross-origin-embedder-policy");
    headers.delete("cross-origin-resource-policy");
    headers.delete("x-frame-options");
    headers.delete("content-security-policy-report-only");
    const safe = X.applyProxyResponseHeaders(headers, target, X.isNavigation(request));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: safe });
  };
  X.shellResponse = async request => {
    const response = await fetch(request);
    const headers = X.applyProxyResponseHeaders(response.headers, self.location.origin, true);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  };
})();
