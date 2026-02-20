# `apps/desktop` — Electron App

Thin Electron wrapper that loads the **Expo web build** in a `BrowserWindow`. Adds native OS capabilities — file picker, tray, window chrome — on top of the existing React/web UI.

---

## Architecture

```
Browser renderer (React/Expo web)
        │
        │  contextBridge (window.electronBridge)
        ▼
    preload.ts  ──────────────────────────────▶  main.ts (Node.js)
                                                  │
                                                  ├── dialog.showOpenDialog()
                                                  ├── fs.readFileSync()
                                                  └── BrowserWindow
```

`contextBridge` is the **only** communication channel between the web UI and Node.js. `nodeIntegration` is disabled for security.

---

## Directory Structure

```
apps/desktop/
├── src/
│   ├── main.ts            # Electron main process
│   └── preload.ts         # IPC bridge (contextBridge)
├── dist/                  # Compiled JS (tsc output)
├── build/                 # Icon assets for packaging
├── tsconfig.json
├── package.json
└── electron-builder.yml   # Packaging config
```

---

## Running in Development

```bash
# Option A — build web first, then launch Electron
pnpm build:web          # from repo root
pnpm electron:dev       # from repo root

# Option B — point Electron at the Expo dev server
# In main.ts, isDev=true loads http://localhost:8081
pnpm dev:mobile         # in one terminal
pnpm --filter desktop electron:dev   # in another
```

---

## Building for Distribution

```bash
# 1. Build the Expo web export
pnpm build:web   # → apps/mobile/dist/

# 2. Compile desktop TypeScript
pnpm --filter desktop build   # → apps/desktop/dist/

# 3. Package with electron-builder
pnpm --filter desktop dist
```

Output is placed in `apps/desktop/dist/packages/`:

| Platform | Format | Command flag |
|---|---|---|
| Windows | NSIS installer (`.exe`) | `--win` |
| macOS | Disk image (`.dmg`) | `--mac` |
| Linux | AppImage | `--linux` |

---

## IPC API (`window.electronBridge`)

The bridge is typed in `src/preload.ts`. In the renderer (React code), use it as:

```ts
// Open native file picker
const result = await window.electronBridge.openFile();
// result: { type: 'txt', name: string, content: string }
//       | { type: 'pdf', name: string, base64: string }
//       | null

// Read a file by path (e.g. from drag-and-drop)
const result = await window.electronBridge.readFile('/path/to/file.pdf');

// Current platform
const platform = window.electronBridge.platform; // 'win32' | 'darwin' | 'linux'
```

For **PDF files**, the main process returns the raw bytes as base64. The renderer decodes them and passes the `ArrayBuffer` to `extractTextFromPdf()` from `@speed-reader/core`.

---

## Window Configuration

| Setting | Value |
|---|---|
| Default size | 1200 × 800 |
| Minimum size | 480 × 600 |
| Background | `#000000` |
| Title bar | `hiddenInset` on macOS, default on Windows/Linux |
| Node integration | disabled |
| Context isolation | enabled |

---

## Security Notes

- `nodeIntegration: false` — renderer cannot access Node APIs directly
- `contextIsolation: true` — preload script runs in an isolated context
- `webSecurity: true` — standard same-origin policy applies
- Only explicitly exposed IPC channels are callable from the renderer
- External links are opened in the default browser via `shell.openExternal`, not in the app

---

## electron-builder Config (`electron-builder.yml`)

Key sections:

```yaml
extraResources:
  - from: ../../apps/mobile/dist   # Expo web build
    to: web                        # copied into the app bundle as resources/web/
```

The main process references this path when running packaged:

```ts
const indexPath = path.join(__dirname, '../../mobile/dist/index.html');
win.loadFile(indexPath);
```

When `app.isPackaged` is true, the path resolves inside `resources/web/`.

---

## Adding Native Features

To expose a new native capability to the renderer:

1. **`src/main.ts`** — add an `ipcMain.handle('channel:name', handler)` call
2. **`src/preload.ts`** — expose it via `contextBridge.exposeInMainWorld`:
   ```ts
   contextBridge.exposeInMainWorld('electronBridge', {
     // existing…
     newFeature: () => ipcRenderer.invoke('channel:name'),
   });
   ```
3. Use it in React: `window.electronBridge.newFeature()`

Add the TypeScript type to the `electronBridge` interface so the renderer gets autocomplete.
