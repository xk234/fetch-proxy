/* DexX / Eruda Edit Page tool.
 * Direct page editing with isolated UI, lazy Monaco enhancement, and safe teardown.
 */
export function installEditPageTool(win = window, doc = win.document, loadMonaco = null) {
  if (!win?.eruda || !doc || win.__n3xnEditPageInstalled) return false;
  const eruda = win.eruda;
  const tool = {
    name: "Edit Page",
    init($el) {
      this.$el = $el;
      this.host = $el?.get?.(0) || $el?.[0] || $el;
      this.mount();
    },
    show() { this.$el?.show?.(); this.layout?.(); this.ensureMonaco?.(); return this; },
    hide() { this.$el?.hide?.(); return this; },
    destroy() { this.dispose?.(); this.$el?.remove?.(); }
  };
  tool.mount = function () {
    const host = this.host;
    if (!host) return;
    host.replaceChildren();
    host.style.cssText = "width:100%;height:100%;min-height:0;overflow:hidden;box-sizing:border-box;";
    const root = doc.createElement("section");
    root.className = "n3xn-edit-page";
    root.innerHTML = `
      <style>
        .n3xn-edit-page{height:100%;min-height:0;display:flex;flex-direction:column;background:#0b1019;color:#e8eef8;font:13px system-ui;overflow:hidden}
        .n3xn-edit-page *{box-sizing:border-box}
        .n3xn-edit-page button,.n3xn-edit-page select,.n3xn-edit-page input{font:inherit;color:inherit;background:#172235;border:1px solid #34445e;border-radius:6px;padding:6px 9px}
        .n3xn-edit-page button{cursor:pointer}.n3xn-edit-page button[aria-pressed=true],.n3xn-edit-page button.active{border-color:#258bff;background:#12345a}
        .n3xn-edit-page button:disabled{opacity:.4;cursor:not-allowed}
        .n3xn-edit-page .ep-top{display:flex;gap:6px;align-items:center;padding:8px;border-bottom:1px solid #26364d;flex-wrap:wrap}
        .n3xn-edit-page .ep-title{font-weight:700;margin-right:auto}.n3xn-edit-page .ep-status{padding:5px 9px;color:#9fb0c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .n3xn-edit-page .ep-toolbar{display:flex;gap:5px;align-items:center;padding:7px;flex-wrap:wrap;border-bottom:1px solid #26364d}
        .n3xn-edit-page .ep-work{flex:1;min-height:0;position:relative;overflow:hidden}
        .n3xn-edit-page .ep-code,.n3xn-edit-page .ep-visual{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0;resize:none;padding:12px;background:#080d15;color:#dbeafe;font:12px/1.5 ui-monospace,monospace;tab-size:2}
        .n3xn-edit-page .ep-visual{overflow:auto;padding:18px;font:14px/1.55 system-ui;background:#fff;color:#172033;outline:0}
        .n3xn-edit-page .ep-visual[contenteditable=true]{outline:2px solid #258bff;outline-offset:-2px}
        .n3xn-edit-page .ep-hidden{display:none!important}
        .n3xn-edit-page .ep-storage{flex:1;min-height:0;overflow:hidden}.n3xn-edit-page .ep-help{padding:5px 9px;color:#91a4bf;font-size:11px;border-top:1px solid #26364d}
      </style>
      <div class="ep-top">
        <span class="ep-title">Edit Page</span>
        <button type="button" data-mode="code" aria-pressed="true">‹code› Code</button>
        <button type="button" data-mode="visual" aria-pressed="false">‹visual› Visual</button><button type="button" data-mode="storage" aria-pressed="false">Storage</button>
        <button type="button" data-action="refresh">Refresh snapshot</button><button type="button" data-action="listeners">Track listeners: off</button><button type="button" data-action="blocksi">Blocksi cleanup: off</button><label>Startup logs <select data-diag-limit><option value="100">100</option><option value="250">250</option><option value="500">500</option><option value="1000">1,000</option></select></label><label>Args/log <select data-diag-args><option value="8">8</option><option value="16">16</option><option value="32">32</option></select></label><label>Console history <select data-log-limit><option value="300">300</option><option value="1000">1,000</option><option value="3000">3,000</option><option value="10000">10,000</option></select></label>
        <button type="button" data-action="export">Export HTML</button>
        <button type="button" data-action="undo">Undo</button>
        <button type="button" data-action="redo">Redo</button>
      </div>
      <div class="ep-toolbar" data-code-tools>
        <button type="button" data-action="apply-code">Apply code</button>
        <button type="button" data-action="format">Format HTML</button>
        <button type="button" data-action="find">Find</button>
        <label>Indent <select data-indent><option value="2">2</option><option value="4">4</option><option value="tab">Tab</option></select></label>
      </div>
      <div class="ep-toolbar ep-hidden" data-visual-tools>
        <button type="button" data-action="toggle-edit" aria-pressed="false">Enable text editing</button><button type="button" data-action="apply-visual">Apply visual changes</button><button type="button" data-action="clear-selection">Clear selection</button>
        <button type="button" data-command="bold"><b>B</b></button><button type="button" data-command="italic"><i>I</i></button><button type="button" data-command="underline"><u>U</u></button>
        <button type="button" data-command="insertUnorderedList">Bullets</button><button type="button" data-command="insertOrderedList">Numbered</button>
        <select data-format><option value="">Format</option><option value="p">Paragraph</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option><option value="pre">Code block</option></select>
        <button type="button" data-action="link">Link</button><button type="button" data-action="image">Image</button>
        <button type="button" data-action="color">Text color</button><button type="button" data-action="remove-format">Clear format</button>
        <button type="button" data-action="duplicate">Duplicate</button><button type="button" data-action="delete">Delete</button>
        <button type="button" data-action="up">Move up</button><button type="button" data-action="down">Move down</button>
        <button type="button" data-action="inspect">Inspect selection</button>
      </div>
      <div class="ep-storage ep-hidden" data-storage-host></div><div class="ep-work">
        <textarea class="ep-code" spellcheck="false" aria-label="HTML source editor"></textarea>
        <article class="ep-visual ep-hidden" tabindex="0" aria-label="Visual page editor"></article>
      </div>
      <div class="ep-status" role="status">Ready. Code edits apply to the live body; scripts and Eruda-owned nodes are protected.</div>
      <div class="ep-help">Visual mode is a direct contenteditable editing surface. Changes are local to the current page and are not saved to its server.</div>
    `;
    host.appendChild(root);
    this.root = root;
    const $ = (selector) => root.querySelector(selector);
    const codeSurface = () => this.codeHost || code;
    const code = $(".ep-code"), visual = $(".ep-visual"), status = $(".ep-status"), storageHost = $("[data-storage-host]");
    let mode = "code", editable = false, editor = null, history = [], historyIndex = -1, blocksiObserver = null, listenerTracking = false, storageMounted = false;
    let baseline = "", disposed = false;
    const setStatus = (message) => { if (status.isConnected) status.textContent = message; };
    const knownBlocksi = (node) => {
      if (!node || node.nodeType !== 1) return false;
      const id = String(node.id || "").toLowerCase();
      const cls = typeof node.className === "string" ? node.className.toLowerCase() : "";
      return id === "__blocksi_iframe_blocked__" ||
        ((id.includes("blocksi") || cls.includes("blocksi")) && /blocked|overlay/.test(id + " " + cls));
    };
    const cleanBlocksiTree = (node) => {
      if (!node || node.nodeType !== 1) return 0;
      let removed = 0;
      if (knownBlocksi(node)) { node.remove(); return 1; }
      for (const child of Array.from(node.querySelectorAll?.("*") || [])) {
        if (knownBlocksi(child)) { child.remove(); removed++; }
      }
      return removed;
    };
    const setBlocksiCleanup = (enabled) => {
      if (blocksiObserver) { blocksiObserver.disconnect(); blocksiObserver = null; }
      if (enabled) {
        const removed = cleanBlocksiTree(doc.body);
        blocksiObserver = new win.MutationObserver(records => {
          for (const record of records) for (const node of record.addedNodes) cleanBlocksiTree(node);
        });
        blocksiObserver.observe(doc.body, {childList:true,subtree:true});
        setStatus("Targeted Blocksi cleanup enabled. Watching added nodes only; no attribute/text observation.");
        return removed;
      }
      setStatus("Targeted Blocksi cleanup disabled.");
      return 0;
    };
    const listenerPref = (() => { try { return win.localStorage.getItem("n3xn_eruda_listener_tracking") === "1"; } catch (_) { return false; } })();
    const applyListenerTracking = (enabled) => {
      listenerTracking = !!enabled;
      try { eruda.get("elements")?.config?.set?.("overrideEventTarget", listenerTracking); } catch (_) {}
      try { win.localStorage.setItem("n3xn_eruda_listener_tracking", listenerTracking ? "1" : "0"); } catch (_) {}
      const button = $('[data-action="listeners"]');
      if (button) button.textContent = "Track listeners: " + (listenerTracking ? "on" : "off");
      setStatus(listenerTracking ? "Elements event-listener tracking enabled; page listener registration is now instrumented." : "Elements event-listener tracking disabled.");
    };
    const diagLimit = $('[data-diag-limit]');
    const diagArgs = $('[data-diag-args]');
    try {
      diagLimit.value = win.localStorage.getItem("n3xn_eruda_diagnostic_limit") || "100";
      diagArgs.value = win.localStorage.getItem("n3xn_eruda_diagnostic_args") || "8";
    } catch (_) {}
    const saveDiagnostics = () => {
      try {
        win.localStorage.setItem("n3xn_eruda_diagnostic_limit", diagLimit.value);
        win.localStorage.setItem("n3xn_eruda_diagnostic_args", diagArgs.value);
      } catch (_) {}
      setStatus("Startup diagnostic limits saved for the next page load.");
    };
    diagLimit.addEventListener("change", saveDiagnostics);
    diagArgs.addEventListener("change", saveDiagnostics);
    const historySelect = $('[data-log-limit]');
    try { historySelect.value = win.localStorage.getItem("n3xn_eruda_log_limit") || "300"; } catch (_) {}
    historySelect.addEventListener("change", () => {
      const limit = Math.max(100, Math.min(10000, Number(historySelect.value) || 300));
      try { eruda.get("console")?.config?.set?.("maxLogNum", limit); } catch (_) {}
      try { win.localStorage.setItem("n3xn_eruda_log_limit", String(limit)); } catch (_) {}
      setStatus("Console history limit set to " + limit.toLocaleString() + " entries.");
    });
    applyListenerTracking(listenerPref);
    const snapshot = () => {
      const clone = doc.body.cloneNode(true);
      clone.querySelectorAll("[data-eruda],.eruda-container,.eruda-entry-btn,[data-n3xn-edit-page-ui]").forEach(node => node.remove());
      clone.querySelectorAll("script").forEach(node => node.remove());
      return clone.innerHTML;
    };
    const remember = (value) => {
      if (historyIndex >= 0 && history[historyIndex] === value) return;
      history = history.slice(0, historyIndex + 1);
      history.push(value);
      if (history.length > 40) history.shift();
      historyIndex = history.length - 1;
    };
    const setCode = (value) => {
      if (editor) editor.setValue(value);
      code.value = value;
    };
    const getCode = () => editor ? editor.getValue() : code.value;
    const refresh = () => {
      baseline = snapshot();
      setCode(baseline);
      visual.innerHTML = baseline;
      remember(baseline);
      setStatus("Snapshot refreshed from the live page.");
    };
    const isProtected = (node) => {
      if (!node || node.nodeType !== 1) return false;
      const identity = ((node.id || "") + " " +
        (typeof node.className === "string" ? node.className : "")).toLowerCase();
      return !!node.shadowRoot || identity.includes("eruda") ||
        node.hasAttribute("data-eruda") || node.localName === "script";
    };
    const sameNodeKind = (live, target) => {
      if (!live || !target || live.nodeType !== target.nodeType) return false;
      if (live.nodeType === 1) return live.namespaceURI === target.namespaceURI && live.localName === target.localName;
      return live.nodeType === 3 || live.nodeType === 8;
    };
    const preserveLiveResourceAttribute = (tag, attribute) => {
      const name = String(attribute || "").toLowerCase();
      if (["img","source","picture"].includes(tag))
        return ["src","srcset","sizes","crossorigin","referrerpolicy","loading","decoding"].includes(name);
      if (tag === "video" || tag === "audio")
        return ["src","poster","preload","crossorigin"].includes(name);
      return false;
    };
    const syncElementAttributes = (live, target) => {
      const tag = String(live.localName || "").toLowerCase();
      Array.from(live.attributes).forEach(attr => {
        if (preserveLiveResourceAttribute(tag, attr.name)) return;
        if (!target.hasAttributeNS(attr.namespaceURI, attr.localName))
          live.removeAttributeNS(attr.namespaceURI, attr.localName);
      });
      Array.from(target.attributes).forEach(attr => {
        if (preserveLiveResourceAttribute(tag, attr.name)) return;
        if (live.getAttributeNS(attr.namespaceURI, attr.localName) !== attr.value)
          live.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
      });
    };
    // This mirrors the in-place Sources apply path: reuse matching live nodes,
    // preserve listeners/framework references/form state/resources, and never
    // replace the body or debugger-owned subtrees.
    const patchNode = (live, target, isRoot = false) => {
      if (!sameNodeKind(live, target)) return false;
      if (live.nodeType === 3 || live.nodeType === 8) {
        if (live.nodeValue !== target.nodeValue) live.nodeValue = target.nodeValue;
        return true;
      }
      if (isProtected(live) || isProtected(target)) return true;
      if (!isRoot) syncElementAttributes(live, target);
      if (!isRoot && ["input","textarea","select"].includes(live.localName)) return true;
      const targetChildren = Array.from(target.childNodes).filter(node =>
        !(node.nodeType === 1 && node.localName === "script")
      );
      const liveChildren = Array.from(live.childNodes);
      let cursor = 0;
      for (const targetChild of targetChildren) {
        while (cursor < liveChildren.length && isProtected(liveChildren[cursor])) cursor++;
        const current = liveChildren[cursor] || null;
        if (current && sameNodeKind(current, targetChild)) {
          patchNode(current, targetChild);
          cursor++;
        } else {
          live.insertBefore(doc.importNode(targetChild, true), current);
        }
      }
      while (cursor < liveChildren.length) {
        const stale = liveChildren[cursor++];
        if (stale.parentNode === live && !isProtected(stale)) stale.remove();
      }
      return true;
    };
    const applyParsedBody = parsedBody => {
      if (!doc.body) throw new Error("The current page has no body element.");
      if (!parsedBody) throw new Error("The edited HTML has no body element.");
      cleanBlocksiTree(parsedBody);
      patchNode(doc.body, parsedBody, true);
      cleanBlocksiTree(doc.body);
    };
    const applyCode = () => {
      if (!editor) {
        setStatus("Apply is paused because Monaco has not initialized. Reopen Code and wait for “Monaco ready”; no page changes were made.");
        return;
      }
      try {
        const parsed = new win.DOMParser().parseFromString(getCode(), "text/html");
        if (!parsed.body) throw new Error("Could not parse HTML.");
        if (!win.confirm("Apply this HTML to the live page body? Scripts and Eruda UI are preserved; ordinary DOM content and attributes will change.")) return;
        applyParsedBody(parsed.body);
        if (parsed.title) doc.title = parsed.title;
        baseline = snapshot();
        visual.innerHTML = baseline;
        remember(baseline);
        setStatus("HTML applied to the live page. Scripts were not executed.");
      } catch (error) { setStatus("Apply failed: " + (error.message || error)); }
    };
    const setMode = (next) => {
      mode = next;
      codeSurface().classList.toggle("ep-hidden", next !== "code");
      visual.classList.toggle("ep-hidden", next !== "visual");
      storageHost.classList.toggle("ep-hidden", next !== "storage");
      $("[data-code-tools]").classList.toggle("ep-hidden", next !== "code");
      $("[data-visual-tools]").classList.toggle("ep-hidden", next !== "visual");
      root.querySelectorAll("[data-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === next)));
      if (next === "visual") { visual.innerHTML = getCode(); visual.contentEditable = String(editable); }
      if (next === "storage" && !storageMounted) { storageMounted = true; import("/xk/runtime/dexx-edit-storage.js?v=4.9.15").then(({mountEditPageStorage}) => mountEditPageStorage(storageHost, win, doc)).catch(error => { storageHost.textContent = "Storage explorer failed to load: " + (error.message || error); }); }
      else if (editor) editor.layout();
    };
    let selectedNode = null;
    const selectedElement = () => selectedNode && visual.contains(selectedNode) ? selectedNode : null;
    const clearSelection = () => {
      visual.querySelectorAll("[data-ep-selected]").forEach(node => {
        node.removeAttribute("data-ep-selected");
        node.style.outline = node.dataset.epPreviousOutline || "";
        delete node.dataset.epPreviousOutline;
      });
      selectedNode = null;
    };
    const selectVisualNode = node => {
      if (!node || node === visual || !visual.contains(node)) return;
      clearSelection();
      selectedNode = node;
      node.dataset.epPreviousOutline = node.style.outline || "";
      node.dataset.epSelected = "1";
      node.style.outline = "2px solid #258bff";
      setStatus("<" + node.localName + "> selected • Alt+click or Alt+Backspace/Delete to remove.");
    };
    const applyVisual = () => {
      if (!win.confirm("Apply Visual mode changes to the live page? Scripts and Eruda UI are protected.")) return;
      try {
        const visualCopy = visual.cloneNode(true);
        visualCopy.querySelectorAll("[data-ep-selected]").forEach(node => {
          node.removeAttribute("data-ep-selected");
          node.style.outline = node.dataset.epPreviousOutline || "";
          delete node.dataset.epPreviousOutline;
        });
        const parsed = new win.DOMParser().parseFromString(visualCopy.innerHTML, "text/html");
        applyParsedBody(parsed.body);
        baseline = snapshot(); setCode(baseline); visual.innerHTML = baseline;
        clearSelection(); remember(baseline); setStatus("Visual changes applied.");
      } catch (error) { setStatus("Visual apply failed: " + (error.message || error)); }
    };
    const command = (name, value) => { visual.focus(); doc.execCommand(name, false, value); setCode(visual.innerHTML); };
    root.addEventListener("click", async (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.mode) { setMode(button.dataset.mode); if (button.dataset.mode === "code") this.ensureMonaco?.(); return; }
      const action = button.dataset.action;
      try {
        if (action === "refresh") refresh();
        else if (action === "apply-visual") applyVisual();
        else if (action === "clear-selection") { clearSelection(); setStatus("Selection cleared."); }
        else if (action === "listeners") applyListenerTracking(!listenerTracking);
        else if (action === "blocksi") {
          const enabled = !blocksiObserver;
          setBlocksiCleanup(enabled);
          button.textContent = "Blocksi cleanup: " + (enabled ? "on" : "off");
        }
        else if (action === "apply-code") applyCode();
        else if (action === "toggle-edit") {
          editable = !editable; visual.contentEditable = String(editable);
          button.setAttribute("aria-pressed", String(editable)); button.textContent = editable ? "Disable editing" : "Enable editing";
          setStatus(editable ? "Visual editing enabled. Select and edit page content." : "Visual editing disabled.");
        } else if (action === "format") {
          const indent = $("[data-indent]").value;
          const source = getCode().replace(/>\s*</g, ">\n<").replace(/\n{3,}/g, "\n\n");
          setCode(source); setStatus("Basic HTML whitespace formatting applied; attributes and inline text preserved.");
        } else if (action === "find") {
          const query = win.prompt("Find text in HTML source:");
          if (query) { const at = getCode().toLowerCase().indexOf(query.toLowerCase()); if (at >= 0) { code.focus(); code.setSelectionRange(at, at + query.length); } else setStatus("Text not found."); }
        } else if (action === "export") {
          const html = "<!doctype html>\n<html>\n<head><meta charset=\"utf-8\"><title>" + (doc.title || "Edited page") + "</title></head>\n<body>\n" + getCode() + "\n</body>\n</html>";
          const url = win.URL.createObjectURL(new win.Blob([html], {type:"text/html;charset=utf-8"}));
          const a = doc.createElement("a"); a.href = url; a.download = "edited-page.html"; a.click(); win.setTimeout(() => win.URL.revokeObjectURL(url), 1200);
          setStatus("Exported edited-page.html.");
        } else if (action === "undo" || action === "redo") {
          const next = historyIndex + (action === "undo" ? -1 : 1);
          if (next >= 0 && next < history.length) { historyIndex = next; setCode(history[next]); visual.innerHTML = history[next]; setStatus(action === "undo" ? "Undo." : "Redo."); }
        } else if (action === "link") { const url = win.prompt("Link URL:"); if (url) command("createLink", url); }
        else if (action === "image") { const url = win.prompt("Image URL:"); if (url) command("insertImage", url); }
        else if (action === "color") { const color = win.prompt("CSS color:", "#258bff"); if (color) command("foreColor", color); }
        else if (action === "remove-format") command("removeFormat");
        else if (action === "duplicate" || action === "delete" || action === "up" || action === "down") {
          const node = selectedElement();
          if (!node || node === visual) { setStatus("Select an element in Visual mode first."); return; }
          if (action === "duplicate") node.after(node.cloneNode(true));
          if (action === "delete") node.remove();
          if (action === "up" && node.previousElementSibling) node.parentNode.insertBefore(node, node.previousElementSibling);
          if (action === "down" && node.nextElementSibling) node.parentNode.insertBefore(node.nextElementSibling, node);
          setCode(visual.innerHTML);
        } else if (action === "inspect") {
          const node = selectedElement();
          if (node) { eruda.get("elements")?.select?.(node); eruda.show("elements"); }
        }
      } catch (error) { setStatus("Action failed: " + (error.message || error)); }
    });
    root.querySelectorAll("[data-command]").forEach(button => button.addEventListener("click", () => command(button.dataset.command)));
    $("[data-format]").addEventListener("change", event => { if (event.target.value) command("formatBlock", event.target.value); event.target.value = ""; });
    code.addEventListener("input", () => setStatus("Unsaved code changes."));
    code.addEventListener("blur", () => remember(getCode()));
    visual.addEventListener("input", () => { setCode(visual.innerHTML); setStatus("Unsaved visual changes."); });
    visual.addEventListener("blur", () => remember(visual.innerHTML));
    visual.addEventListener("click", event => {
      const target = event.target.closest("*");
      if (!target || target === visual) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.altKey) { target.remove(); selectedNode = null; setCode(visual.innerHTML); setStatus("Element deleted with Alt+click."); return; }
      selectVisualNode(target);
    });
    visual.addEventListener("keydown", event => {
      if ((event.altKey && (event.key === "Backspace" || event.key === "Delete")) ||
          (!editable && (event.key === "Backspace" || event.key === "Delete"))) {
        const node = selectedElement();
        if (node) { event.preventDefault(); node.remove(); selectedNode = null; setCode(visual.innerHTML); setStatus("Selected element deleted."); }
      }
    });
    const initial = snapshot();
    baseline = initial; setCode(initial); visual.innerHTML = initial; remember(initial);
    this.ensureMonaco = () => {
      if (editor || !loadMonaco || disposed) return;
      const currentValue = getCode();
      const fallbackHost = code;
      setStatus("Loading the locally cached Monaco editor…");
      Promise.resolve().then(() => loadMonaco()).then((base) => {
        if (disposed || !fallbackHost.isConnected || !win.monaco?.editor) return;
        const styleRoot = root.getRootNode?.();
        const cssRoot = styleRoot && styleRoot.nodeType === 11 ? styleRoot : (doc.head || doc.documentElement);
        const cssBase = String(base || win.__n3xnMonacoBase || "/monaco/min/").replace(/\\/?$/, "/");
        for (const [name, href] of [
          ["editor", cssBase + "vs/editor/editor.main.css"],
          ["codicons", cssBase + "vs/base/browser/ui/codicons/codicon/codicon.css"]
        ]) {
          if (!cssRoot.querySelector?.('link[data-dexx-edit-monaco="' + name + '"]')) {
            const link = doc.createElement("link");
            link.rel = "stylesheet";
            link.href = href;
            link.dataset.dexxEditMonaco = name;
            cssRoot.appendChild(link);
          }
        }
        const editorHost = doc.createElement("div");
        editorHost.className = "ep-code";
        fallbackHost.replaceWith(editorHost);
        this.codeHost = editorHost;
        editor = win.monaco.editor.create(editorHost, {
          value: currentValue, language: "html", theme: "n3xn-eruda-live",
          automaticLayout: true, minimap: {enabled:false}, fontSize:12,
          wordWrap:"on", scrollBeyondLastLine:false, tabSize:2,
          lineNumbers:"on", renderLineHighlight:"line"
        });
        editor.onDidChangeModelContent(() => { setStatus("Unsaved code changes."); });
        editor.onDidBlurEditorWidget(() => remember(editor.getValue()));
        this.layout = () => editor?.layout();
        setStatus("Monaco ready • HTML source editing enabled.");
      }).catch(error => setStatus("Monaco unavailable; native editor remains usable. " + (error.message || error)));
    };
    this.dispose = () => { disposed = true; blocksiObserver?.disconnect(); blocksiObserver = null; try { editor?.dispose(); } catch (_) {} };
  };
  try { eruda.add(tool); win.__n3xnEditPageInstalled = true; return true; }
  catch (error) { win.console?.warn?.("[DexX Edit Page] Tool registration failed:", error); return false; }
}
