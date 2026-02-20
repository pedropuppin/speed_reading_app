/**
 * Preload script — runs in the renderer context with access to Node APIs.
 * Exposes a safe bridge via contextBridge so the renderer can interact
 * with the main process without enabling nodeIntegration.
 */
import { contextBridge, ipcRenderer } from 'electron';

export type FileResult =
  | { type: 'txt'; name: string; content: string }
  | { type: 'pdf'; name: string; base64: string }
  | null;

contextBridge.exposeInMainWorld('electronBridge', {
  /** Open native file picker and return file data */
  openFile: (): Promise<FileResult> => ipcRenderer.invoke('dialog:openFile'),

  /** Read a file at a given path (e.g. from drag-and-drop) */
  readFile: (filePath: string): Promise<FileResult> =>
    ipcRenderer.invoke('file:read', filePath),

  /** Platform info */
  platform: process.platform,
});
