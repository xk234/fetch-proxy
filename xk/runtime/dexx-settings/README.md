# DexX FetchProxy settings modules

The D button and Eruda's DexX tool both mount the same settings application directly inside their own closed Shadow DOM roots (no iframe):
- `app.js`: embeddable settings application shell and module loader.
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
- Keep module imports inside `app.js`; they execute as ES modules with module-local scope, not as page globals.
- The page-side host and Eruda tool mount each app inside a closed Shadow DOM. The app's CSS is scoped to that root; module code uses lexical module scope and does not publish module globals.
- Keep module CSS in `app.css`; it cannot leak into the proxied page.
- Use the explicit bridge object passed to `mountDexXSettings` for page actions. Do not use `postMessage` or expose the proxied page's DOM/global object to settings modules.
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
