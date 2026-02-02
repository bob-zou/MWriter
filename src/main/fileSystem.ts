import { dialog, BrowserWindow } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileEntry[];
}

/**
 * Opens a file dialog and returns the selected file path and content.
 */
export async function openFile(
  mainWindow: BrowserWindow
): Promise<{ filePath: string; content: string } | null> {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkd'] },
      { name: 'Text', extensions: ['txt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, 'utf-8');
  return { filePath, content };
}

/**
 * Saves content to a file.
 */
export async function saveFile(filePath: string, content: string): Promise<boolean> {
  try {
    await fs.writeFile(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error('Failed to save file:', error);
    return false;
  }
}

/**
 * Opens a save dialog and saves content to the selected location.
 */
export async function saveFileAs(
  mainWindow: BrowserWindow,
  content: string
): Promise<string | null> {
  const result = await dialog.showSaveDialog(mainWindow, {
    filters: [
      { name: 'Markdown', extensions: ['md'] },
      { name: 'Text', extensions: ['txt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    defaultPath: 'untitled.md',
  });

  if (result.canceled || !result.filePath) {
    return null;
  }

  await fs.writeFile(result.filePath, content, 'utf-8');
  return result.filePath;
}

/**
 * Reads content from a file.
 */
export async function readFile(filePath: string): Promise<string> {
  return fs.readFile(filePath, 'utf-8');
}

/**
 * Writes content to a file.
 */
export async function writeFile(filePath: string, content: string): Promise<boolean> {
  try {
    await fs.writeFile(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error('Failed to write file:', error);
    return false;
  }
}

/**
 * Opens a directory dialog and returns the selected directory path.
 */
export async function openDirectory(mainWindow: BrowserWindow): Promise<string | null> {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
}

/**
 * Reads directory contents recursively.
 */
export async function readDirectory(dirPath: string, depth = 3): Promise<FileEntry[]> {
  const entries: FileEntry[] = [];

  try {
    const items = await fs.readdir(dirPath, { withFileTypes: true });

    // Sort: directories first, then files, both alphabetically
    items.sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

    for (const item of items) {
      // Skip hidden files and common non-essential directories
      if (item.name.startsWith('.') || item.name === 'node_modules') {
        continue;
      }

      const itemPath = path.join(dirPath, item.name);
      const entry: FileEntry = {
        name: item.name,
        path: itemPath,
        isDirectory: item.isDirectory(),
      };

      // Recursively read subdirectories (with depth limit)
      if (item.isDirectory() && depth > 0) {
        entry.children = await readDirectory(itemPath, depth - 1);
      }

      entries.push(entry);
    }
  } catch (error) {
    console.error('Failed to read directory:', error);
  }

  return entries;
}

/**
 * Opens a dialog to select or create a new folder.
 * The dialog allows creating new folders directly.
 * Returns the selected/created folder path or null if cancelled.
 */
export async function selectOrCreateDirectory(mainWindow: BrowserWindow): Promise<string | null> {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择或新建文件夹',
    buttonLabel: '打开',
    properties: ['openDirectory', 'createDirectory'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
}

/**
 * Exports content as HTML file.
 */
export async function exportHTML(
  mainWindow: BrowserWindow,
  htmlContent: string
): Promise<boolean> {
  const result = await dialog.showSaveDialog(mainWindow, {
    filters: [{ name: 'HTML', extensions: ['html'] }],
    defaultPath: 'document.html',
  });

  if (result.canceled || !result.filePath) {
    return false;
  }

  try {
    await fs.writeFile(result.filePath, htmlContent, 'utf-8');
    return true;
  } catch (error) {
    console.error('Failed to export HTML:', error);
    return false;
  }
}

/**
 * Exports the current page as PDF.
 */
export async function exportPDF(mainWindow: BrowserWindow): Promise<boolean> {
  const result = await dialog.showSaveDialog(mainWindow, {
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
    defaultPath: 'document.pdf',
  });

  if (result.canceled || !result.filePath) {
    return false;
  }

  try {
    const pdfData = await mainWindow.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: {
        top: 1,
        bottom: 1,
        left: 1,
        right: 1,
      },
    });

    await fs.writeFile(result.filePath, pdfData);
    return true;
  } catch (error) {
    console.error('Failed to export PDF:', error);
    return false;
  }
}

/**
 * Creates a new directory.
 */
export async function createDirectory(dirPath: string): Promise<boolean> {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return true;
  } catch (error) {
    console.error('Failed to create directory:', error);
    return false;
  }
}

/**
 * Creates a new file with empty content.
 */
export async function createFile(filePath: string): Promise<boolean> {
  try {
    await fs.writeFile(filePath, '', 'utf-8');
    return true;
  } catch (error) {
    console.error('Failed to create file:', error);
    return false;
  }
}

/**
 * Deletes a file.
 */
export async function deleteFile(filePath: string): Promise<boolean> {
  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Failed to delete file:', error);
    return false;
  }
}

/**
 * Deletes a directory recursively.
 */
export async function deleteDirectory(dirPath: string): Promise<boolean> {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
    return true;
  } catch (error) {
    console.error('Failed to delete directory:', error);
    return false;
  }
}

/**
 * Moves a file or directory to a new location.
 * Returns the new path on success, null on failure.
 */
export async function moveItem(
  sourcePath: string,
  destDir: string
): Promise<string | null> {
  try {
    const fileName = path.basename(sourcePath);
    const destPath = path.join(destDir, fileName);
    await fs.rename(sourcePath, destPath);
    return destPath;
  } catch (error) {
    console.error('Failed to move item:', error);
    return null;
  }
}

/**
 * Renames a file or directory.
 * Returns the new path on success, null on failure.
 */
export async function renameItem(
  oldPath: string,
  newName: string
): Promise<string | null> {
  try {
    const parentDir = path.dirname(oldPath);
    const newPath = path.join(parentDir, newName);
    await fs.rename(oldPath, newPath);
    return newPath;
  } catch (error) {
    console.error('Failed to rename item:', error);
    return null;
  }
}

/**
 * Copies a file with _copy suffix.
 * Returns the new path on success, null on failure.
 */
export async function copyFile(sourcePath: string): Promise<string | null> {
  try {
    const parentDir = path.dirname(sourcePath);
    const ext = path.extname(sourcePath);
    const baseName = path.basename(sourcePath, ext);

    // Generate copy name: filename_copy.ext or filename_copy_2.ext, etc.
    let copyNum = 0;
    let newPath: string;
    do {
      const suffix = copyNum === 0 ? '_copy' : `_copy_${copyNum + 1}`;
      newPath = path.join(parentDir, `${baseName}${suffix}${ext}`);
      copyNum++;
    } while (await fs.access(newPath).then(() => true).catch(() => false));

    await fs.copyFile(sourcePath, newPath);
    return newPath;
  } catch (error) {
    console.error('Failed to copy file:', error);
    return null;
  }
}
