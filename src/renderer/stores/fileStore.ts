import { create } from 'zustand';

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileEntry[];
  isExpanded?: boolean;
}

export interface FolderEntry {
  rootPath: string;
  name: string;
  files: FileEntry[];
  isExpanded: boolean;
}

export interface NewItemInput {
  parentPath: string;
  type: 'file' | 'folder';
}

export interface FileState {
  // Directory state - now supports multiple folders
  folders: FolderEntry[];
  selectedPath: string | null;
  isInitialized: boolean;

  // New item input state
  newItemInput: NewItemInput | null;

  // Actions
  initializeFileStore: () => Promise<void>;
  addFolder: () => Promise<void>;
  removeFolder: (rootPath: string) => void;
  toggleFolderExpand: (rootPath: string) => void;
  toggleDirectory: (path: string) => void;
  expandToFile: (filePath: string) => void;
  setSelectedPath: (path: string | null) => void;

  // New item input actions
  setNewItemInput: (input: NewItemInput | null) => void;

  // File operations
  createFile: (parentPath: string, fileName: string) => Promise<boolean>;
  createDirectory: (parentPath: string, dirName: string) => Promise<boolean>;
  deleteItem: (path: string, isDirectory: boolean) => Promise<boolean>;
  moveItem: (sourcePath: string, destDir: string) => Promise<boolean>;
  renameItem: (oldPath: string, newName: string) => Promise<string | null>;
  copyFile: (sourcePath: string) => Promise<string | null>;

  // Operations
  refreshFolder: (rootPath: string) => Promise<void>;
  refreshAllFolders: () => Promise<void>;
  refreshFolderContaining: (itemPath: string) => Promise<void>;
}

export const useFileStore = create<FileState>((set, get) => ({
  // Initial state
  folders: [],
  selectedPath: null,
  isInitialized: false,
  newItemInput: null,

  // Initialize from settings (restore last opened directories)
  initializeFileStore: async () => {
    if (get().isInitialized) return;

    try {
      const settings = await window.electronAPI.loadSettings();
      const directories = settings.lastOpenedDirectories || [];

      if (directories.length > 0) {
        const folders: FolderEntry[] = [];

        for (const dirPath of directories) {
          try {
            const files = await window.electronAPI.readDirectory(dirPath);
            const name = dirPath.split('/').pop() || dirPath;
            folders.push({
              rootPath: dirPath,
              name,
              files,
              isExpanded: true,
            });
          } catch {
            // Directory no longer exists, skip it
            console.warn('Directory no longer exists:', dirPath);
          }
        }

        // Update settings with only valid directories
        const validPaths = folders.map((f) => f.rootPath);
        if (validPaths.length !== directories.length) {
          await window.electronAPI.updateSettings({
            lastOpenedDirectories: validPaths,
          });
        }

        set({ folders, isInitialized: true });
      } else {
        set({ isInitialized: true });
      }
    } catch (error) {
      console.error('Failed to initialize file store:', error);
      set({ isInitialized: true });
    }
  },

  // Add a new folder
  addFolder: async () => {
    const dirPath = await window.electronAPI.selectOrCreateDirectory();
    if (!dirPath) return;

    const { folders } = get();

    // Check if folder is already added
    if (folders.some((f) => f.rootPath === dirPath)) {
      console.warn('Folder already opened:', dirPath);
      return;
    }

    try {
      const files = await window.electronAPI.readDirectory(dirPath);
      const name = dirPath.split('/').pop() || dirPath;
      const newFolder: FolderEntry = {
        rootPath: dirPath,
        name,
        files,
        isExpanded: true,
      };

      const newFolders = [...folders, newFolder];
      set({ folders: newFolders });

      // Save to settings
      await window.electronAPI.updateSettings({
        lastOpenedDirectories: newFolders.map((f) => f.rootPath),
      });
    } catch (error) {
      console.error('Failed to open folder:', error);
    }
  },

  // Remove a folder
  removeFolder: (rootPath) => {
    const { folders, selectedPath } = get();
    const newFolders = folders.filter((f) => f.rootPath !== rootPath);

    // Clear selected path if it was in the removed folder
    let newSelectedPath = selectedPath;
    if (selectedPath && selectedPath.startsWith(rootPath)) {
      newSelectedPath = null;
    }

    set({ folders: newFolders, selectedPath: newSelectedPath });

    // Save to settings
    window.electronAPI.updateSettings({
      lastOpenedDirectories: newFolders.map((f) => f.rootPath),
    });
  },

  // Toggle folder expand/collapse
  toggleFolderExpand: (rootPath) => {
    set((state) => ({
      folders: state.folders.map((folder) =>
        folder.rootPath === rootPath
          ? { ...folder, isExpanded: !folder.isExpanded }
          : folder
      ),
    }));
  },

  // Toggle directory expand/collapse within a folder's file tree
  toggleDirectory: (path) => {
    const toggleInTree = (entries: FileEntry[]): FileEntry[] => {
      return entries.map((entry) => {
        if (entry.path === path && entry.isDirectory) {
          return { ...entry, isExpanded: !entry.isExpanded };
        }
        if (entry.children) {
          return { ...entry, children: toggleInTree(entry.children) };
        }
        return entry;
      });
    };

    set((state) => ({
      folders: state.folders.map((folder) => ({
        ...folder,
        files: toggleInTree(folder.files),
      })),
    }));
  },

  // Expand all parent directories to reveal a file and select it
  expandToFile: (filePath) => {
    const { folders } = get();

    // Find which folder contains this file
    const targetFolder = folders.find((f) => filePath.startsWith(f.rootPath));
    if (!targetFolder) return;

    const rootPath = targetFolder.rootPath;

    // Get all parent directory paths
    const relativePath = filePath.slice(rootPath.length + 1);
    const parts = relativePath.split('/');
    const parentPaths: string[] = [];

    let currentPath = rootPath;
    for (let i = 0; i < parts.length - 1; i++) {
      currentPath = `${currentPath}/${parts[i]}`;
      parentPaths.push(currentPath);
    }

    // Expand all parent directories
    const expandParents = (entries: FileEntry[]): FileEntry[] => {
      return entries.map((entry) => {
        if (entry.isDirectory && parentPaths.includes(entry.path)) {
          return {
            ...entry,
            isExpanded: true,
            children: entry.children ? expandParents(entry.children) : undefined,
          };
        }
        if (entry.children) {
          return { ...entry, children: expandParents(entry.children) };
        }
        return entry;
      });
    };

    set((state) => ({
      folders: state.folders.map((folder) =>
        folder.rootPath === rootPath
          ? { ...folder, isExpanded: true, files: expandParents(folder.files) }
          : folder
      ),
      selectedPath: filePath,
    }));
  },

  setSelectedPath: (selectedPath) => set({ selectedPath }),

  // Set new item input state
  setNewItemInput: (newItemInput) => set({ newItemInput }),

  // Create a new file
  createFile: async (parentPath, fileName) => {
    const filePath = `${parentPath}/${fileName}`;
    const success = await window.electronAPI.createFile(filePath);
    if (success) {
      await get().refreshFolderContaining(parentPath);
    }
    return success;
  },

  // Create a new directory
  createDirectory: async (parentPath, dirName) => {
    const dirPath = `${parentPath}/${dirName}`;
    const success = await window.electronAPI.createDirectory(dirPath);
    if (success) {
      await get().refreshFolderContaining(parentPath);
    }
    return success;
  },

  // Delete a file or directory
  deleteItem: async (path, isDirectory) => {
    const success = isDirectory
      ? await window.electronAPI.deleteDirectory(path)
      : await window.electronAPI.deleteFile(path);
    if (success) {
      const parentPath = path.substring(0, path.lastIndexOf('/'));
      await get().refreshFolderContaining(parentPath);
      // Clear selected path if deleted item was selected
      const { selectedPath } = get();
      if (selectedPath && selectedPath.startsWith(path)) {
        set({ selectedPath: null });
      }
    }
    return success;
  },

  // Move a file or directory
  moveItem: async (sourcePath, destDir) => {
    const newPath = await window.electronAPI.moveItem(sourcePath, destDir);
    if (newPath) {
      await get().refreshAllFolders();
      // Update selected path if moved item was selected
      const { selectedPath } = get();
      if (selectedPath && selectedPath.startsWith(sourcePath)) {
        const relativePath = selectedPath.slice(sourcePath.length);
        set({ selectedPath: newPath + relativePath });
      }
      return true;
    }
    return false;
  },

  // Rename a file or directory
  renameItem: async (oldPath, newName) => {
    const newPath = await window.electronAPI.renameItem(oldPath, newName);
    if (newPath) {
      const parentPath = oldPath.substring(0, oldPath.lastIndexOf('/'));
      await get().refreshFolderContaining(parentPath);
      // Update selected path if renamed item was selected
      const { selectedPath } = get();
      if (selectedPath && selectedPath.startsWith(oldPath)) {
        const relativePath = selectedPath.slice(oldPath.length);
        set({ selectedPath: newPath + relativePath });
      }
      return newPath;
    }
    return null;
  },

  // Copy a file
  copyFile: async (sourcePath) => {
    const newPath = await window.electronAPI.copyFile(sourcePath);
    if (newPath) {
      const parentPath = sourcePath.substring(0, sourcePath.lastIndexOf('/'));
      await get().refreshFolderContaining(parentPath);
      return newPath;
    }
    return null;
  },

  // Refresh a specific folder while preserving expanded states
  refreshFolder: async (rootPath) => {
    try {
      const newFiles = await window.electronAPI.readDirectory(rootPath);

      set((state) => {
        const folder = state.folders.find((f) => f.rootPath === rootPath);
        if (!folder) return state;

        // Build a map of expanded paths from the old tree
        const expandedPaths = new Set<string>();
        const collectExpandedPaths = (entries: FileEntry[]) => {
          for (const entry of entries) {
            if (entry.isDirectory && entry.isExpanded) {
              expandedPaths.add(entry.path);
            }
            if (entry.children) {
              collectExpandedPaths(entry.children);
            }
          }
        };
        collectExpandedPaths(folder.files);

        // Apply expanded states to the new tree
        const applyExpandedStates = (entries: FileEntry[]): FileEntry[] => {
          return entries.map((entry) => {
            if (entry.isDirectory) {
              const isExpanded = expandedPaths.has(entry.path);
              return {
                ...entry,
                isExpanded,
                children: entry.children ? applyExpandedStates(entry.children) : undefined,
              };
            }
            return entry;
          });
        };

        const filesWithState = applyExpandedStates(newFiles);

        return {
          folders: state.folders.map((f) =>
            f.rootPath === rootPath ? { ...f, files: filesWithState } : f
          ),
        };
      });
    } catch (error) {
      console.error('Failed to refresh folder:', error);
    }
  },

  // Refresh all folders
  refreshAllFolders: async () => {
    const { folders } = get();
    for (const folder of folders) {
      await get().refreshFolder(folder.rootPath);
    }
  },

  // Refresh the folder containing a specific item
  refreshFolderContaining: async (itemPath) => {
    const { folders } = get();
    const folder = folders.find((f) => itemPath.startsWith(f.rootPath));
    if (folder) {
      await get().refreshFolder(folder.rootPath);
    }
  },
}));
