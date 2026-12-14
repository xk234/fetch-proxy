/* Target normalization and route dispatch. */
(() => {
  const X = self.XKSW;
  const USER = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
  const safeDecode = value => { try { return decodeURIComponent(value); } catch (_) { return value; } };
  const normalizeTarget = rawValue => {
    let raw = String(rawValue || "").trim();
    if (!raw) throw new Error("Missing target URL.");
    raw = raw.replace(/\^/g, ".");
    // Scramjet-compatible scheme-less host/path input defaults to HTTPS.
    if (/^\/\//.test(raw)) raw = "https:" + raw;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = "https://" + raw;
    const target = new URL(raw);
    if (!["http:", "https:"].includes(target.protocol)) {
      throw new Error("This static fetch transport currently supports HTTP and HTTPS targets only.");
    }
    if (target.username || target.password) throw new Error("Credentials are not allowed in target URLs.");
    target.hash = "";
    if (!target.pathname.endsWith("/")) target.pathname += "/";
    return target.href;
  };
  const githubUserTarget = (owner, path = "") => {
    owner = safeDecode(owner || "");
    if (!USER.test(owner)) throw new Error("Invalid GitHub Pages username.");
    const cleanPath = String(path || "").split("/").filter(Boolean).map(safeDecode).join("/");
    return "https://" + owner.toLowerCase() + ".github.io/" + cleanPath;
  };
  const normalizeDecodedTarget = decodedValue => {
    let decoded = String(decodedValue || "").trim().replace(/\\^/g, ".");
    if (!decoded) throw new Error("Decoded target is empty.");
    // Any decoded hostname that is a valid GitHub account name and contains
    // no dot is interpreted as that account's User Pages host.
    let candidate = decoded;
    if (/^https?:\\/\\//i.test(candidate)) {
      const parsed = new URL(candidate);
      if (!parsed.hostname.includes(".") && USER.test(parsed.hostname)) {
        return normalizeTarget("https://" + parsed.hostname + ".github.io" + parsed.pathname + parsed.search);
      }
    } else {
      candidate = candidate.replace(/^\\/\\//, "");
      const host = candidate.split("/")[0];
      if (host && !host.includes(".") && USER.test(host)) {
        return normalizeTarget(githubUserTarget(host, candidate.split("/").slice(1).join("/")));
      }
    }
    return normalizeTarget(decoded);
  };
  const decodeRoutePayload = (pathname, prefix) => {
    const raw = pathname.slice(prefix.length).replace(/\/$/, "");
    if (!raw) throw new Error("Missing route target.");
    return X.decodeRouteLayers(raw);
  };
  X.parseTargetRoute = url => {
    const path = url.pathname;
    if (path.startsWith("/:u/")) {
      const pieces = path.slice(4).split("/");
      const owner = pieces.shift();
      return { target: normalizeTarget(githubUserTarget(owner, pieces.join("/"))), kind: "user-pages" };
    }
    if (path.startsWith("/:x/")) {
      const decoded = decodeRoutePayload(path, "/:x/");
      return { target: normalizeDecodedTarget(decoded), kind: "dexx-codec" };
    }
    if (path.startsWith("/:xc/")) {
      const decoded = decodeRoutePayload(path, "/:xc/");
      return { target: normalizeDecodedTarget(decoded), kind: "legacy-codec" };
    }
    if (path.startsWith("/:/")) {
      const decoded = decodeRoutePayload(path, "/:/");
      return { target: normalizeDecodedTarget(decoded), kind: "url" };
    }
    return null;
  };
  X.normalizeTarget = normalizeTarget;
})();
