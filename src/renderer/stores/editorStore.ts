import { create } from 'zustand';
import { useFileStore } from './fileStore';

export interface EditorState {
  // File state
  content: string;
  filePath: string | null;
  fileName: string;
  isModified: boolean;
  isInitialized: boolean;

  // UI state
  showSidebar: boolean;

  // Actions
  initializeEditor: () => Promise<void>;
  setContent: (content: string) => void;
  setFilePath: (path: string | null) => void;
  setFileName: (name: string) => void;
  setModified: (modified: boolean) => void;
  toggleSidebar: () => void;

  // File operations
  newFile: () => void;
  openFile: (path: string, content: string, name: string) => void;
  closeFile: (path: string) => void;
  updateFilePath: (oldPath: string, newPath: string) => void;
  saveFile: () => Promise<boolean>;
}

// Internal flag to skip modification marking after file operations
let skipNextModified = false;

// Auto-save throttle state
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let lastSaveTime = 0;
const AUTO_SAVE_INTERVAL = 500; // 0.5 second minimum between saves

// Throttled auto-save function
const scheduleAutoSave = (saveFunc: () => Promise<void>) => {
  const now = Date.now();
  const timeSinceLastSave = now - lastSaveTime;

  // Clear any pending save
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }

  if (timeSinceLastSave >= AUTO_SAVE_INTERVAL) {
    // Enough time has passed, save immediately
    lastSaveTime = now;
    saveFunc();
  } else {
    // Schedule save for later
    const delay = AUTO_SAVE_INTERVAL - timeSinceLastSave;
    autoSaveTimer = setTimeout(() => {
      lastSaveTime = Date.now();
      saveFunc();
      autoSaveTimer = null;
    }, delay);
  }
};

export const useEditorStore = create<EditorState>((set, get) => ({
  // Initial state
  content: '# Welcome to MWriter\n\nStart writing your markdown here...\n',
  filePath: null,
  fileName: 'Untitled',
  isModified: false,
  isInitialized: false,
  showSidebar: true,

  // Initialize from settings (restore last opened file)
  initializeEditor: async () => {
    if (get().isInitialized) return;

    try {
      const settings = await window.electronAPI.loadSettings();
      // Only restore last opened file if there are directories opened
      const hasDirectories =
        settings.lastOpenedDirectories &&
        settings.lastOpenedDirectories.length > 0;

      if (hasDirectories && settings.lastOpenedFile) {
        // Check if the file is within one of the opened directories
        const fileInOpenedDir = settings.lastOpenedDirectories.some((dir) =>
          settings.lastOpenedFile?.startsWith(dir)
        );

        if (fileInOpenedDir) {
          try {
            const content = await window.electronAPI.readFile(
              settings.lastOpenedFile
            );
            const fileName =
              settings.lastOpenedFile.split('/').pop() || 'Untitled';
            // Skip next modification marking from editor normalization
            skipNextModified = true;
            set({
              content,
              filePath: settings.lastOpenedFile,
              fileName,
              isModified: false,
              isInitialized: true,
            });
            // Expand directory tree to show the file
            useFileStore.getState().expandToFile(settings.lastOpenedFile);
          } catch {
            // File no longer exists, clear the setting
            console.warn('Last opened file no longer exists');
            await window.electronAPI.updateSettings({ lastOpenedFile: null });
            set({ isInitialized: true });
          }
        } else {
          // File is not in any opened directory, clear the setting
          await window.electronAPI.updateSettings({ lastOpenedFile: null });
          set({ isInitialized: true });
        }
      } else {
        set({ isInitialized: true });
      }
    } catch (error) {
      console.error('Failed to initialize editor:', error);
      set({ isInitialized: true });
    }
  },

  // Actions
  setContent: (newContent) => {
    const { content: currentContent, filePath } = get();
    // Only mark as modified if content actually changed
    if (newContent !== currentContent) {
      // Skip modification marking after file operations (open/new)
      // This handles editor normalization that may slightly change content
      if (skipNextModified) {
        skipNextModified = false;
        set({ content: newContent });
      } else {
        set({ content: newContent, isModified: true });
        // Auto-save if file has a path (already saved before)
        if (filePath) {
          scheduleAutoSave(async () => {
            const state = get();
            // Double-check file still has path and is modified
            if (state.filePath && state.isModified) {
              const success = await window.electronAPI.writeFile(
                state.filePath,
                state.content
              );
              if (success) {
                set({ isModified: false });
              }
            }
          });
        }
      }
    }
  },

  setFilePath: (filePath) => set({ filePath }),

  setFileName: (fileName) => set({ fileName }),

  setModified: (isModified) => set({ isModified }),

  toggleSidebar: () => set((state) => ({ showSidebar: !state.showSidebar })),

  // File operations
  newFile: () => {
    // Skip next modification marking from editor normalization
    skipNextModified = true;
    set({
      content: '',
      filePath: null,
      fileName: 'Untitled',
      isModified: false,
    });
    // Clear last opened file in settings
    window.electronAPI.updateSettings({ lastOpenedFile: null });
  },

  openFile: (path, content, name) => {
    // Skip next modification marking from editor normalization
    skipNextModified = true;
    set({
      content,
      filePath: path,
      fileName: name,
      isModified: false,
    });
    // Save to settings
    window.electronAPI.updateSettings({ lastOpenedFile: path });
  },

  closeFile: (path) => {
    const { filePath } = get();
    // Only close if the current file matches the path
    if (filePath === path) {
      set({
        content: '',
        filePath: null,
        fileName: 'Untitled',
        isModified: false,
      });
      // Clear last opened file in settings
      window.electronAPI.updateSettings({ lastOpenedFile: null });
    }
  },

  updateFilePath: (oldPath, newPath) => {
    const { filePath } = get();
    // Only update if the current file matches the old path
    if (filePath === oldPath) {
      const newFileName = newPath.split('/').pop() || 'Untitled';
      set({
        filePath: newPath,
        fileName: newFileName,
      });
      // Update settings
      window.electronAPI.updateSettings({ lastOpenedFile: newPath });
    }
  },

  saveFile: async () => {
    const { content, filePath } = get();

    if (!filePath) {
      // No file path, use save as
      const newPath = await window.electronAPI.saveFileAs(content);
      if (newPath) {
        const fileName = newPath.split('/').pop() || 'Untitled';
        set({ filePath: newPath, fileName, isModified: false });
        // Save to settings
        window.electronAPI.updateSettings({ lastOpenedFile: newPath });
        return true;
      }
      return false;
    }

    const success = await window.electronAPI.writeFile(filePath, content);
    if (success) {
      set({ isModified: false });
    }
    return success;
  },
}));
