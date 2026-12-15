# DexX FetchProxy settings modules

The D button and Eruda's DexX tool both load the same settings application:
- `app.html` / `app.js`: settings application shell and module loader.
- `app.css`: styles scoped to the settings document.
- `modules/*.js`: independent ES modules exporting `render(root, context)`.
- `../dexx-settings.js`: page-side bridge, D/F5 overlays, and the closed Shadow DOM host.

## Add a module

1. Create `modules/<name>.js`.
2. Export a `render(root, context)` function.
3. Import it in `app.js`.
4. Add an entry to the `modules` array.

A module can use the context helpers `el`, `button`, `section`, `note`, `select`, `input`, `checkbox`, and `range`. Shared settings and persistence helpers are exposed on the context object.

## Isolation rules

- Do not inject individual settings modules into the proxied document.
- Keep module imports inside `app.js`; they execute in the settings iframe's own JavaScript realm.
- The page-side host is mounted in a closed Shadow DOM. The app iframe is same-origin and sandboxed with scripts and same-origin storage enabled, so it can use localStorage, IndexedDB, and the controlling service worker without sharing the proxied page's JavaScript global scope.
- Keep module CSS in `app.css`; it cannot leak into the proxied page.
- Use the parent message bridge for page actions. The host validates messages by checking the sending iframe's WindowProxy before handling them.
- Avoid adding globals to the proxied page. The only public page-side bridge is `window.__DEXX_FETCHPROXY_SETTINGS__`, used by the Eruda plugin.

## Existing bridge actions

- `apply`: apply page preferences and forward request preferences to the service worker.
- `identity`: apply title and favicon overrides.
- `keybinds`: update the shared shortcut map.
- `capture-keybind`: start shortcut capture in the settings iframe.
- `reset-position`: reset the D or F5 position.
- `warm-monaco` / `monaco-status`: control and inspect the service-worker Monaco cache.
- `close`: close the D-button panel.

New features should add a small, explicit bridge action rather than exposing the page's DOM or global object to a module.
