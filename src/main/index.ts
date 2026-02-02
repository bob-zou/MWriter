import { app, BrowserWindow, ipcMain, Menu, protocol, net, shell } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { createAppMenu } from './menu';
import {
  openFile,
  saveFileAs,
  readFile,
  writeFile,
  openDirectory,
  readDirectory,
  selectOrCreateDirectory,
  exportHTML,
  exportPDF,
  createDirectory,
  createFile,
  deleteFile,
  deleteDirectory,
  moveItem,
  renameItem,
  copyFile,
} from './fileSystem';
import {
  loadSettings,
  saveSettings,
  updateSettings,
  saveImage,
  AppSettings,
} from './settings';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// Register custom protocol for local images
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'local-image',
    privileges: {
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;
let appSettings: AppSettings | null = null;

const createWindow = async () => {
  // Load settings
  appSettings = await loadSettings();
  const { window: windowSettings } = appSettings;

  // Create the browser window with saved dimensions
  mainWindow = new BrowserWindow({
    width: windowSettings.width,
    height: windowSettings.height,
    x: windowSettings.x,
    y: windowSettings.y,
    minWidth: 800,
    minHeight: 600,
    title: 'MWriter',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // Restore maximized state
  if (windowSettings.isMaximized) {
    mainWindow.maximize();
  }

  // Set app menu
  const menu = createAppMenu(mainWindow);
  Menu.setApplicationMenu(menu);

  // Load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`)
    );
  }

  // Open DevTools in development mode (when using Vite dev server).
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.webContents.openDevTools();
  }

  // Save window state on close
  mainWindow.on('close', async () => {
    if (mainWindow && appSettings) {
      const isMaximized = mainWindow.isMaximized();
      // Only save bounds if not maximized
      if (!isMaximized) {
        const bounds = mainWindow.getBounds();
        appSettings.window = {
          width: bounds.width,
          height: bounds.height,
          x: bounds.x,
          y: bounds.y,
          isMaximized: false,
        };
      } else {
        appSettings.window.isMaximized = true;
      }
      await saveSettings(appSettings);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

// Register IPC handlers
function registerIPCHandlers() {
  // Dialog operations
  ipcMain.handle('dialog:openFile', async () => {
    if (!mainWindow) return null;
    return openFile(mainWindow);
  });

  ipcMain.handle('dialog:saveFile', async (_event, content: string) => {
    if (!mainWindow) return false;
    // This requires having a current file path stored
    // For now, redirect to saveAs
    return saveFileAs(mainWindow, content);
  });

  ipcMain.handle('dialog:saveFileAs', async (_event, content: string) => {
    if (!mainWindow) return null;
    return saveFileAs(mainWindow, content);
  });

  ipcMain.handle('dialog:openDirectory', async () => {
    if (!mainWindow) return null;
    return openDirectory(mainWindow);
  });

  ipcMain.handle('dialog:selectOrCreateDirectory', async () => {
    if (!mainWindow) return null;
    return selectOrCreateDirectory(mainWindow);
  });

  // File operations
  ipcMain.handle('file:read', async (_event, filePath: string) => {
    return readFile(filePath);
  });

  ipcMain.handle('file:write', async (_event, filePath: string, content: string) => {
    return writeFile(filePath, content);
  });

  // Directory operations
  ipcMain.handle('dir:read', async (_event, dirPath: string) => {
    return readDirectory(dirPath);
  });

  // Export operations
  ipcMain.handle('export:html', async (_event, htmlContent: string) => {
    if (!mainWindow) return false;
    return exportHTML(mainWindow, htmlContent);
  });

  ipcMain.handle('export:pdf', async () => {
    if (!mainWindow) return false;
    return exportPDF(mainWindow);
  });

  // App info
  ipcMain.handle('app:version', () => {
    return app.getVersion();
  });

  // Settings operations
  ipcMain.handle('settings:load', async () => {
    return loadSettings();
  });

  ipcMain.handle('settings:save', async (_event, settings: AppSettings) => {
    appSettings = settings;
    return saveSettings(settings);
  });

  ipcMain.handle(
    'settings:update',
    async (_event, partialSettings: Partial<AppSettings>) => {
      appSettings = await updateSettings(partialSettings);
      return appSettings;
    }
  );

  // Image operations
  ipcMain.handle(
    'image:save',
    async (_event, base64Data: string, mimeType: string) => {
      return saveImage(base64Data, mimeType);
    }
  );

  // Shell operations
  ipcMain.handle('shell:openExternal', async (_event, url: string) => {
    await shell.openExternal(url);
  });

  // File system operations
  ipcMain.handle('fs:createDirectory', async (_event, dirPath: string) => {
    return createDirectory(dirPath);
  });

  ipcMain.handle('fs:createFile', async (_event, filePath: string) => {
    return createFile(filePath);
  });

  ipcMain.handle('fs:deleteFile', async (_event, filePath: string) => {
    return deleteFile(filePath);
  });

  ipcMain.handle('fs:deleteDirectory', async (_event, dirPath: string) => {
    return deleteDirectory(dirPath);
  });

  ipcMain.handle('fs:moveItem', async (_event, source: string, dest: string) => {
    return moveItem(source, dest);
  });

  ipcMain.handle('fs:renameItem', async (_event, oldPath: string, newName: string) => {
    return renameItem(oldPath, newName);
  });

  ipcMain.handle('fs:copyFile', async (_event, sourcePath: string) => {
    return copyFile(sourcePath);
  });
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.on('ready', () => {
  // Register protocol handler for local images
  protocol.handle('local-image', (request) => {
    const filePath = decodeURIComponent(request.url.replace('local-image://', ''));
    return net.fetch(`file://${filePath}`);
  });

  registerIPCHandlers();
  createWindow();
});

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On macOS it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
