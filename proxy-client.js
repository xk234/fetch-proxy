/* Static proxy client: target selection and SW controls. */
(() => {
  if (!("serviceWorker" in navigator)) return;
  const ready = navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(() => navigator.serviceWorker.ready);
  window.XKProxy = {
    async selectGitHubPages(input) {
      const raw = String(input || "").trim();
      const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
      if (url.protocol !== "https:" || !/(^|\.)github\.io$/i.test(url.hostname)) {
        throw new TypeError("Enter an HTTPS *.github.io URL.");
      }
      if (!url.pathname.endsWith("/")) url.pathname += "/";
      const bytes = new TextEncoder().encode(url.href);
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      const payload = "~.b(" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "") + ")";
      await ready;
      location.assign("/:xc/" + payload + "/");
    },
    async clearStickyTarget() {
      await ready;
      const controller = navigator.serviceWorker.controller;
      if (!controller) throw new Error("Reload once so the Service Worker controls this page.");
      const channel = new MessageChannel();
      const result = new Promise(resolve => channel.port1.onmessage = event => resolve(event.data));
      controller.postMessage({ type: "XK_CLEAR_STICKY_TARGET" }, [channel.port2]);
      return result;
    },
    async getStickyTarget() {
      await ready;
      const controller = navigator.serviceWorker.controller;
      if (!controller) return null;
      const channel = new MessageChannel();
      const result = new Promise(resolve => channel.port1.onmessage = event => resolve(event.data?.target || null));
      controller.postMessage({ type: "XK_GET_STICKY_TARGET" }, [channel.port2]);
      return result;
    }
  };
})();
