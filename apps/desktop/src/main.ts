import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 480,
    minHeight: 600,
    backgroundColor: '#000000',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
    icon: path.join(__dirname, '../../../apps/mobile/assets/icon.png'),
  });

  if (isDev) {
    // Load from Expo dev server when in development
    win.loadURL('http://localhost:8081');
    win.webContents.openDevTools();
  } else {
    // Load from built Expo web export
    const indexPath = path.join(__dirname, '../../mobile/dist/index.html');
    win.loadFile(indexPath);
  }

  // Open external links in the default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  return win;
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────

/** Show native file open dialog and return file path + contents */
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'Text Files', extensions: ['txt', 'pdf'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const ext = path.extname(filePath).toLowerCase();
  const name = path.basename(filePath, ext);

  if (ext === '.txt') {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { type: 'txt', name, content };
  } else if (ext === '.pdf') {
    // For PDF, return the binary as base64 so the renderer can parse with pdfjs
    const buffer = fs.readFileSync(filePath);
    return { type: 'pdf', name, base64: buffer.toString('base64') };
  }

  return null;
});

/** Read a file by path and return contents (for drag-and-drop) */
ipcMain.handle('file:read', async (_event, filePath: string) => {
  if (!fs.existsSync(filePath)) return null;
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.txt') {
    return { type: 'txt', content: fs.readFileSync(filePath, 'utf-8') };
  } else if (ext === '.pdf') {
    const buffer = fs.readFileSync(filePath);
    return { type: 'pdf', base64: buffer.toString('base64') };
  }
  return null;
});

// ─── App Lifecycle ────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
