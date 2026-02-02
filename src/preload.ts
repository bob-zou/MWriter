// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts

import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations (to be implemented)
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: (content: string) => ipcRenderer.invoke('dialog:saveFile', content),
  saveFileAs: (content: string) => ipcRenderer.invoke('dialog:saveFileAs', content),
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke('file:write', filePath, content),

  // Directory operations
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  selectOrCreateDirectory: () => ipcRenderer.invoke('dialog:selectOrCreateDirectory'),
  readDirectory: (dirPath: string) => ipcRenderer.invoke('dir:read', dirPath),

  // Export operations
  exportHTML: (content: string) => ipcRenderer.invoke('export:html', content),
  exportPDF: () => ipcRenderer.invoke('export:pdf'),

  // App info
  getAppVersion: () => ipcRenderer.invoke('app:version'),

  // Settings operations
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (settings: AppSettings) =>
    ipcRenderer.invoke('settings:save', settings),
  updateSettings: (partialSettings: Partial<AppSettings>) =>
    ipcRenderer.invoke('settings:update', partialSettings),

  // Image operations
  saveImage: (base64Data: string, mimeType: string) =>
    ipcRenderer.invoke('image:save', base64Data, mimeType),

  // Open external URL
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),

  // File system operations
  createDirectory: (dirPath: string) =>
    ipcRenderer.invoke('fs:createDirectory', dirPath),
  createFile: (filePath: string) =>
    ipcRenderer.invoke('fs:createFile', filePath),
  deleteFile: (filePath: string) =>
    ipcRenderer.invoke('fs:deleteFile', filePath),
  deleteDirectory: (dirPath: string) =>
    ipcRenderer.invoke('fs:deleteDirectory', dirPath),
  moveItem: (source: string, dest: string) =>
    ipcRenderer.invoke('fs:moveItem', source, dest),
  renameItem: (oldPath: string, newName: string) =>
    ipcRenderer.invoke('fs:renameItem', oldPath, newName),
  copyFile: (sourcePath: string) =>
    ipcRenderer.invoke('fs:copyFile', sourcePath),

  // Event listeners
  onMenuAction: (callback: (action: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, action: string) => callback(action);
    ipcRenderer.on('menu:action', handler);
    // Return cleanup function
    return () => {
      ipcRenderer.removeListener('menu:action', handler);
    };
  },
});

// Type definitions for settings
export interface AppSettings {
  lastOpenedDirectories: string[];
  lastOpenedFile: string | null;
  appTheme: 'light' | 'dark' | 'system';
  codeTheme: string;
  window: {
    width: number;
    height: number;
    x?: number;
    y?: number;
    isMaximized?: boolean;
  };
}

// Type definitions for the exposed API
export interface ElectronAPI {
  openFile: () => Promise<{ filePath: string; content: string } | null>;
  saveFile: (content: string) => Promise<boolean>;
  saveFileAs: (content: string) => Promise<string | null>;
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, content: string) => Promise<boolean>;
  openDirectory: () => Promise<string | null>;
  selectOrCreateDirectory: () => Promise<string | null>;
  readDirectory: (dirPath: string) => Promise<FileEntry[]>;
  exportHTML: (content: string) => Promise<boolean>;
  exportPDF: () => Promise<boolean>;
  getAppVersion: () => Promise<string>;
  loadSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<boolean>;
  updateSettings: (partialSettings: Partial<AppSettings>) => Promise<AppSettings>;
  saveImage: (base64Data: string, mimeType: string) => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  createDirectory: (dirPath: string) => Promise<boolean>;
  createFile: (filePath: string) => Promise<boolean>;
  deleteFile: (filePath: string) => Promise<boolean>;
  deleteDirectory: (dirPath: string) => Promise<boolean>;
  moveItem: (source: string, dest: string) => Promise<string | null>;
  renameItem: (oldPath: string, newName: string) => Promise<string | null>;
  copyFile: (sourcePath: string) => Promise<string | null>;
  onMenuAction: (callback: (action: string) => void) => () => void;
}

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileEntry[];
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
