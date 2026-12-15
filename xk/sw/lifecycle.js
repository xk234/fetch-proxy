/* Root-scope registration diagnostics and window-settings message protocol. */
(() => {
  const X = self.XKSW;
  X.claimClients = async () => {
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) {
      try { client.postMessage({ type: "XK_SW_ACTIVE", version: X.VERSION, scope: self.registration.scope }); } catch (_) {}
    }
  };
  X.getActiveWindowSettings = async event => {
    const clientId = event?.clientId || event?.resultingClientId || "";
    return clientId ? X.getWindowSettings(clientId) : null;
  };
  X.handleMessage = event => {
    const data = event.data || {};
    if (data.type === "DEXX_VIRTUAL_SW_OFF") {
      const clientId = event.source?.id || "";
      if (clientId) {
        X.virtualSWClients?.delete(clientId);
        event.waitUntil(X.setState("virtual-sw-client:" + clientId, null));
      }
      return;
    }
    if (data.type === "DEXX_VIRTUAL_SW_READY") {
      const clientId = event.source?.id || "";
      if (clientId && typeof data.origin === "string") {
        X.virtualSWClients = X.virtualSWClients || new Map();
        const record = { origin: data.origin, target: String(data.target || ""), updatedAt: Date.now() };
        X.virtualSWClients.set(clientId, record);
        event.waitUntil(X.setState("virtual-sw-client:" + clientId, record));
      }
      return;
    }
    if (X.handleMonacoMessage && X.handleMonacoMessage(event, data)) return;
    if (data.type === "N3XN_DEXX_WINDOW_SETTINGS") {
      const clientId = event.source?.id || "";
      if (clientId && data.scope === "window") {
        event.waitUntil(X.setWindowSettings(clientId, data));
      }
    } else if (data.type === "XK_CLEAR_STICKY_TARGET") {
      event.waitUntil(X.clearStickyTarget().then(() => {
        event.ports[0]?.postMessage({ ok: true, version: X.VERSION });
      }));
    } else if (data.type === "XK_GET_STICKY_TARGET") {
      event.waitUntil(X.getStickyTarget().then(target => {
        event.ports[0]?.postMessage({ ok: true, target, version: X.VERSION });
      }));
    } else if (data.type === "XK_SW_PING") {
      event.ports[0]?.postMessage({ ok: true, version: X.VERSION, scope: self.registration.scope });
    }
  };
})();