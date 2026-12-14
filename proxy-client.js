/* DexX FetchProxy client: root-scope SW registration, takeover checks, and route builders. */
(() => {
  if (!("serviceWorker" in navigator)) {
    console.warn("[DexX FetchProxy] Service Workers are unavailable.");
    return;
  }
  const expectedScript = new URL("/sw.js", location.origin).href;
  const reloadKey = "xk.sw.takeover.v3";
  const report = (state, detail = {}) => {
    document.documentElement.dataset.xkSw = state;
    window.dispatchEvent(new CustomEvent("xk-sw-status", { detail: { state, ...detail } }));
    console.info("[DexX FetchProxy] Service Worker:", state, detail);
  };
  const waitForController = () => new Promise(resolve => {
    if (navigator.serviceWorker.controller) return resolve(navigator.serviceWorker.controller);
    const timer = setTimeout(() => resolve(navigator.serviceWorker.controller || null), 1800);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      clearTimeout(timer);
      resolve(navigator.serviceWorker.controller || null);
    }, { once: true });
  });

  const ready = (async () => {
    try {
      const registration = await navigator.serviceWorker.register(expectedScript, {
        scope: "/", updateViaCache: "none"
      });
      if (new URL(registration.scope).pathname !== "/") {
        throw new Error("The proxy Service Worker did not receive root scope.");
      }
      try { await registration.update(); } catch (error) {
        console.debug("[DexX FetchProxy] SW update check skipped:", error);
      }
      await navigator.serviceWorker.ready;
      let controller = await waitForController();
      if (!controller || controller.scriptURL !== expectedScript) {
        report("waiting-for-control", {
          expectedScript, controller: controller?.scriptURL || null,
          active: registration.active?.scriptURL || null
        });
        if (!sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, "1");
          location.reload();
          return registration;
        }
        throw new Error("Root Service Worker is active but this page is not controlled by /sw.js. Close other tabs for this origin and reload.");
      }
      sessionStorage.removeItem(reloadKey);
      report("controlled", { scope: registration.scope, scriptURL: controller.scriptURL });
      return registration;
    } catch (error) {
      report("error", { message: error?.message || String(error) });
      throw error;
    }
  })();

  const post = async (message) => {
    await ready;
    const controller = navigator.serviceWorker.controller;
    if (!controller || controller.scriptURL !== expectedScript) {
      throw new Error("This page is not controlled by the expected root Service Worker.");
    }
    const channel = new MessageChannel();
    const answer = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Service Worker message timed out.")), 5000);
      channel.port1.onmessage = event => { clearTimeout(timer); resolve(event.data); };
      channel.port1.onmessageerror = () => { clearTimeout(timer); reject(new Error("Invalid Service Worker message response.")); };
    });
    controller.postMessage(message, [channel.port2]);
    return answer;
  };

  window.XKProxy = {
    ready,
    async selectTarget(input, route = "codec") {
      const raw = String(input || "").trim();
      if (!raw) throw new TypeError("Enter a target URL.");
      await ready;
      if (route === "user") location.assign("/:u/" + raw.replace(/^\/+|\/+$/g, "") + "/");
      else location.assign("/:x/" + encodeBase64Route(raw) + "/");
    },
    async clearStickyTarget() {
      return post({ type: "XK_CLEAR_STICKY_TARGET" });
    },
    async getStickyTarget() {
      const result = await post({ type: "XK_GET_STICKY_TARGET" });
      return result?.target || null;
    },
    async ping() { return post({ type: "XK_SW_PING" }); }
  };

  function encodeBase64Route(value) {
    const bytes = new TextEncoder().encode(String(value));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return "~.b(" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "") + ")";
  }
})();
