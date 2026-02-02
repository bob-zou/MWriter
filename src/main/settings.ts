import { app } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Application settings interface
 */
export interface AppSettings {
  // Last opened directories (multiple folders support)
  lastOpenedDirectories: string[];

  // Last opened file
  lastOpenedFile: string | null;

  // Theme settings
  appTheme: 'light' | 'dark' | 'system';
  codeTheme: string;

  // Window settings
  window: {
    width: number;
    height: number;
    x?: number;
    y?: number;
    isMaximized?: boolean;
  };
}

/**
 * Default settings
 */
const DEFAULT_SETTINGS: AppSettings = {
  lastOpenedDirectories: [],
  lastOpenedFile: null,
  appTheme: 'light',
  codeTheme: 'github-light',
  window: {
    width: 1200,
    height: 800,
  },
};

/**
 * Get the settings directory path (~/.MWriter)
 */
function getSettingsDir(): string {
  const homeDir = app.getPath('home');
  return path.join(homeDir, '.MWriter');
}

/**
 * Get the settings file path (~/.MWriter/setting.json)
 */
function getSettingsPath(): string {
  return path.join(getSettingsDir(), 'setting.json');
}

/**
 * Ensure the settings directory exists
 */
async function ensureSettingsDir(): Promise<void> {
  const settingsDir = getSettingsDir();
  try {
    await fs.access(settingsDir);
  } catch {
    await fs.mkdir(settingsDir, { recursive: true });
  }
}

/**
 * Load settings from file. Creates default settings file if it doesn't exist.
 */
export async function loadSettings(): Promise<AppSettings> {
  const settingsPath = getSettingsPath();

  try {
    const content = await fs.readFile(settingsPath, 'utf-8');
    const loadedSettings = JSON.parse(content) as Partial<AppSettings> & {
      lastOpenedDirectory?: string | null;
    };

    // Migrate from old lastOpenedDirectory to lastOpenedDirectories
    let lastOpenedDirectories = loadedSettings.lastOpenedDirectories || [];
    let needsMigration = false;
    if (
      !loadedSettings.lastOpenedDirectories &&
      loadedSettings.lastOpenedDirectory
    ) {
      lastOpenedDirectories = [loadedSettings.lastOpenedDirectory];
      needsMigration = true;
    }

    // Merge with defaults to ensure all fields exist
    const settings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...loadedSettings,
      lastOpenedDirectories,
      window: {
        ...DEFAULT_SETTINGS.window,
        ...loadedSettings.window,
      },
    };

    // Save migrated settings to remove old field
    if (needsMigration) {
      console.log('Migrating settings from lastOpenedDirectory to lastOpenedDirectories');
      await saveSettings(settings);
    }

    return settings;
  } catch {
    // File doesn't exist or is invalid, create default settings file
    console.log('Settings file not found, creating default settings at:', settingsPath);
    const defaultSettings = { ...DEFAULT_SETTINGS };
    await saveSettings(defaultSettings);
    return defaultSettings;
  }
}

/**
 * Save settings to file
 */
export async function saveSettings(settings: AppSettings): Promise<boolean> {
  try {
    await ensureSettingsDir();
    const settingsPath = getSettingsPath();
    const content = JSON.stringify(settings, null, 2);
    await fs.writeFile(settingsPath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error('Failed to save settings:', error);
    return false;
  }
}

/**
 * Update partial settings
 */
export async function updateSettings(
  partialSettings: Partial<AppSettings>
): Promise<AppSettings> {
  const currentSettings = await loadSettings();
  const newSettings: AppSettings = {
    ...currentSettings,
    ...partialSettings,
    window: {
      ...currentSettings.window,
      ...(partialSettings.window || {}),
    },
  };
  await saveSettings(newSettings);
  return newSettings;
}

/**
 * Get the images directory path (~/.MWriter/images)
 */
function getImagesDir(): string {
  return path.join(getSettingsDir(), 'images');
}

/**
 * Ensure the images directory exists
 */
async function ensureImagesDir(): Promise<void> {
  const imagesDir = getImagesDir();
  try {
    await fs.access(imagesDir);
  } catch {
    await fs.mkdir(imagesDir, { recursive: true });
  }
}

/**
 * Save an image from base64 data and return the file path
 */
export async function saveImage(
  base64Data: string,
  mimeType: string
): Promise<string> {
  await ensureImagesDir();

  // Determine file extension from mime type
  const extMap: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
  };
  const ext = extMap[mimeType] || '.png';

  // Generate unique filename with timestamp and random hash
  const timestamp = Date.now();
  const hash = crypto.randomBytes(4).toString('hex');
  const fileName = `img_${timestamp}_${hash}${ext}`;
  const filePath = path.join(getImagesDir(), fileName);

  // Remove data URL prefix if present
  const base64Content = base64Data.replace(/^data:image\/\w+;base64,/, '');

  // Write file
  await fs.writeFile(filePath, Buffer.from(base64Content, 'base64'));

  return filePath;
}
