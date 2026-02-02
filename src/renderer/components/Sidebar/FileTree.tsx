import { useState, useRef, useEffect } from 'react';
import { FileEntry, FolderEntry, useFileStore } from '../../stores/fileStore';
import { useEditorStore } from '../../stores/editorStore';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { ChevronRightIcon, FolderIcon, FileIcon, CopyIcon } from '../Icons';

interface NewItemInputProps {
  parentPath: string;
  type: 'file' | 'folder';
  level: number;
  existingNames: string[];
  onSubmit: (name: string) => void;
  onCancel: () => void;
}

function NewItemInput({ type, level, existingNames, onSubmit, onCancel }: NewItemInputProps) {
  const [name, setName] = useState(type === 'file' ? 'untitled.md' : 'New Folder');
  const [hasError, setHasError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    if (type === 'file') {
      // Select only "untitled" part, not ".md"
      inputRef.current?.setSelectionRange(0, 8);
    } else {
      inputRef.current?.select();
    }
  }, [type]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && name.trim()) {
      // Check for duplicate name
      if (existingNames.includes(name.trim())) {
        setHasError(true);
        return;
      }
      onSubmit(name.trim());
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    // Clear error when user types
    if (hasError) {
      setHasError(false);
    }
  };

  const paddingLeft = 20 + level * 16;

  return (
    <div
      className="flex items-center gap-2 py-1 px-2"
      style={{ paddingLeft }}
    >
      {type === 'folder' ? (
        <FolderIcon className="text-[var(--editor-accent)] flex-shrink-0" />
      ) : (
        <FileIcon className="opacity-70 flex-shrink-0" />
      )}
      <input
        ref={inputRef}
        type="text"
        value={name}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={onCancel}
        className={`flex-1 px-2 py-0.5 text-sm text-[var(--editor-text)] outline-none focus:ring-0 rounded-[2px] transition-colors ${
          hasError ? 'bg-red-100 dark:bg-red-900/30 animate-shake' : 'bg-[var(--editor-highlight)]'
        }`}
        placeholder={type === 'file' ? 'filename.md' : 'folder name'}
      />
    </div>
  );
}

interface RenameInputProps {
  entry: FileEntry;
  level: number;
  existingNames: string[];
  onSubmit: (newName: string) => void;
  onCancel: () => void;
}

function RenameInput({ entry, level, existingNames, onSubmit, onCancel }: RenameInputProps) {
  const [name, setName] = useState(entry.name);
  const [hasError, setHasError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    if (!entry.isDirectory && entry.name.includes('.')) {
      // Select only the name part, not the extension
      const dotIndex = entry.name.lastIndexOf('.');
      inputRef.current?.setSelectionRange(0, dotIndex);
    } else {
      inputRef.current?.select();
    }
  }, [entry]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && name.trim()) {
      // Check for duplicate name (excluding current name)
      const otherNames = existingNames.filter(n => n !== entry.name);
      if (otherNames.includes(name.trim())) {
        setHasError(true);
        return;
      }
      if (name.trim() !== entry.name) {
        onSubmit(name.trim());
      } else {
        onCancel();
      }
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (hasError) {
      setHasError(false);
    }
  };

  const paddingLeft = 20 + level * 16;

  return (
    <div
      className="flex items-center gap-2 py-1 px-2"
      style={{ paddingLeft }}
    >
      {entry.isDirectory ? (
        <>
          <ChevronRightIcon className="opacity-60 flex-shrink-0" />
          <FolderIcon className="text-[var(--editor-accent)] flex-shrink-0" />
        </>
      ) : (
        <>
          <span className="w-3 flex-shrink-0" />
          <FileIcon className="opacity-70 flex-shrink-0" />
        </>
      )}
      <input
        ref={inputRef}
        type="text"
        value={name}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={onCancel}
        className={`flex-1 px-2 py-0.5 text-sm text-[var(--editor-text)] outline-none focus:ring-0 rounded-[2px] transition-colors ${
          hasError ? 'bg-red-100 dark:bg-red-900/30 animate-shake' : 'bg-[var(--editor-highlight)]'
        }`}
      />
    </div>
  );
}

interface FileTreeItemProps {
  entry: FileEntry;
  level: number;
  rootPath: string;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  onDragStart: (e: React.DragEvent, entry: FileEntry) => void;
  onDragOver: (e: React.DragEvent, entry: FileEntry) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, entry: FileEntry) => void;
  dragOverPath: string | null;
  renamingPath: string | null;
  onRenameSubmit: (entry: FileEntry, newName: string) => void;
  onRenameCancel: () => void;
  siblingNames: string[];
  onCopyFile: (path: string) => void;
}

function FileTreeItem({
  entry,
  level,
  rootPath,
  onContextMenu,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  dragOverPath,
  renamingPath,
  onRenameSubmit,
  onRenameCancel,
  siblingNames,
  onCopyFile,
}: FileTreeItemProps) {
  const { selectedPath, setSelectedPath, toggleDirectory, newItemInput, setNewItemInput, createFile, createDirectory } =
    useFileStore();
  const { openFile } = useEditorStore();

  const isSelected = selectedPath === entry.path;
  const isDragOver = dragOverPath === entry.path;
  const isRootFolder = entry.path === rootPath;

  const handleClick = async () => {
    if (entry.isDirectory) {
      toggleDirectory(entry.path);
    } else {
      setSelectedPath(entry.path);
      try {
        const content = await window.electronAPI.readFile(entry.path);
        openFile(entry.path, content, entry.name);
      } catch (error) {
        console.error('Failed to read file:', error);
      }
    }
  };

  const handleNewItemSubmit = async (name: string) => {
    if (!newItemInput) return;
    if (newItemInput.type === 'file') {
      await createFile(newItemInput.parentPath, name);
    } else {
      await createDirectory(newItemInput.parentPath, name);
    }
    setNewItemInput(null);
  };

  const paddingLeft = 20 + level * 16;

  // Show new item input if it belongs to this directory
  const showNewItemInput =
    newItemInput &&
    newItemInput.parentPath === entry.path &&
    entry.isDirectory &&
    entry.isExpanded;

  // Show rename input if this entry is being renamed
  const isRenaming = renamingPath === entry.path;

  if (isRenaming) {
    return (
      <>
        <RenameInput
          entry={entry}
          level={level}
          existingNames={siblingNames}
          onSubmit={(newName) => onRenameSubmit(entry, newName)}
          onCancel={onRenameCancel}
        />
        {entry.isDirectory && entry.isExpanded && (
          <div>
            {entry.children?.map((child) => (
              <FileTreeItem
                key={child.path}
                entry={child}
                level={level + 1}
                rootPath={rootPath}
                onContextMenu={onContextMenu}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                dragOverPath={dragOverPath}
                renamingPath={renamingPath}
                onRenameSubmit={onRenameSubmit}
                onRenameCancel={onRenameCancel}
                siblingNames={entry.children?.map((c) => c.name) || []}
                onCopyFile={onCopyFile}
              />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div
        onClick={handleClick}
        onContextMenu={(e) => onContextMenu(e, entry)}
        draggable={!isRootFolder}
        onDragStart={(e) => onDragStart(e, entry)}
        onDragOver={(e) => onDragOver(e, entry)}
        onDragLeave={onDragLeave}
        onDrop={(e) => onDrop(e, entry)}
        className={`group w-full text-left py-1 px-2 text-sm flex items-center gap-2 hover:bg-[var(--editor-highlight)] transition-colors cursor-pointer ${
          isSelected ? 'bg-[var(--editor-highlight)]' : ''
        } ${isDragOver ? 'bg-[var(--editor-accent)] bg-opacity-20' : ''}`}
        style={{ paddingLeft }}
      >
        {entry.isDirectory ? (
          <>
            <ChevronRightIcon
              className={`opacity-60 transition-transform duration-150 flex-shrink-0 ${
                entry.isExpanded ? 'rotate-90' : ''
              }`}
            />
            <FolderIcon
              isOpen={entry.isExpanded}
              className="text-[var(--editor-accent)] flex-shrink-0"
            />
          </>
        ) : (
          <>
            {/* Spacer for alignment with folder arrow */}
            <span className="w-3 flex-shrink-0" />
            <FileIcon className="opacity-70 flex-shrink-0" />
          </>
        )}
        <span className="truncate text-[var(--editor-text)] flex-1">{entry.name}</span>
        {!entry.isDirectory && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCopyFile(entry.path);
            }}
            className="opacity-0 group-hover:opacity-60 hover:!opacity-100 p-0.5 rounded transition-opacity flex-shrink-0"
            title="Copy file"
          >
            <CopyIcon />
          </button>
        )}
      </div>
      {entry.isDirectory && entry.isExpanded && (
        <div>
          {showNewItemInput && (
            <NewItemInput
              parentPath={newItemInput.parentPath}
              type={newItemInput.type}
              level={level + 1}
              existingNames={entry.children?.map((c) => c.name) || []}
              onSubmit={handleNewItemSubmit}
              onCancel={() => setNewItemInput(null)}
            />
          )}
          {entry.children?.map((child) => (
            <FileTreeItem
              key={child.path}
              entry={child}
              level={level + 1}
              rootPath={rootPath}
              onContextMenu={onContextMenu}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              dragOverPath={dragOverPath}
              renamingPath={renamingPath}
              onRenameSubmit={onRenameSubmit}
              onRenameCancel={onRenameCancel}
              siblingNames={entry.children?.map((c) => c.name) || []}
              onCopyFile={onCopyFile}
            />
          ))}
        </div>
      )}
    </>
  );
}

interface FileTreeProps {
  folder: FolderEntry;
}

export function FileTree({ folder }: FileTreeProps) {
  const {
    setNewItemInput,
    newItemInput,
    createFile,
    createDirectory,
    deleteItem,
    moveItem,
    renameItem,
    copyFile,
    toggleDirectory,
  } = useFileStore();
  const { closeFile, updateFilePath } = useEditorStore();

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    entry: FileEntry;
  } | null>(null);

  const [dragOverPath, setDragOverPath] = useState<string | null>(null);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);

  const handleContextMenu = (e: React.MouseEvent, entry: FileEntry) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, entry });
  };

  const handleCloseContextMenu = () => {
    setContextMenu(null);
  };

  // Helper to expand a folder and set new item input
  const expandAndSetNewItem = (parentPath: string, type: 'file' | 'folder') => {
    const { folders } = useFileStore.getState();
    const targetFolder = folders.find((f) => parentPath.startsWith(f.rootPath));
    if (targetFolder) {
      const expandEntry = (entries: FileEntry[]): boolean => {
        for (const entry of entries) {
          if (entry.path === parentPath && entry.isDirectory && !entry.isExpanded) {
            toggleDirectory(entry.path);
            return true;
          }
          if (entry.children && expandEntry(entry.children)) {
            return true;
          }
        }
        return false;
      };
      expandEntry(targetFolder.files);
    }
    setNewItemInput({ parentPath, type });
  };

  const handleNewFile = (parentPath: string) => expandAndSetNewItem(parentPath, 'file');
  const handleNewFolder = (parentPath: string) => expandAndSetNewItem(parentPath, 'folder');

  const handleDelete = async (path: string, isDirectory: boolean) => {
    const confirmMessage = isDirectory
      ? `Are you sure you want to delete this folder and all its contents?`
      : `Are you sure you want to delete this file?`;

    if (window.confirm(confirmMessage)) {
      // Close the file if it's currently open
      if (!isDirectory) {
        closeFile(path);
      }
      await deleteItem(path, isDirectory);
    }
  };

  const handleRename = (path: string) => {
    setRenamingPath(path);
  };

  const handleRenameSubmit = async (entry: FileEntry, newName: string) => {
    const newPath = await renameItem(entry.path, newName);
    if (newPath && !entry.isDirectory) {
      // Update the file path in the editor if it's open
      updateFilePath(entry.path, newPath);
    }
    setRenamingPath(null);
  };

  const handleCopyFile = async (path: string) => {
    await copyFile(path);
  };

  const handleDragStart = (e: React.DragEvent, entry: FileEntry) => {
    // Prevent dragging root folders
    if (entry.path === folder.rootPath) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', entry.path);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, entry: FileEntry) => {
    if (entry.isDirectory) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDragOverPath(entry.path);
    }
  };

  const handleDragLeave = () => {
    setDragOverPath(null);
  };

  const handleDrop = async (e: React.DragEvent, targetEntry: FileEntry) => {
    e.preventDefault();
    setDragOverPath(null);

    const sourcePath = e.dataTransfer.getData('text/plain');
    if (!sourcePath || !targetEntry.isDirectory) return;

    // Prevent moving to itself or its children
    if (targetEntry.path.startsWith(sourcePath)) {
      console.warn('Cannot move a folder into itself');
      return;
    }

    // Prevent moving to the same parent
    const sourceParent = sourcePath.substring(0, sourcePath.lastIndexOf('/'));
    if (sourceParent === targetEntry.path) {
      return;
    }

    await moveItem(sourcePath, targetEntry.path);
  };

  const getContextMenuItems = (entry: FileEntry): ContextMenuItem[] => {
    // Don't allow renaming root folder
    const isRootFolder = entry.path === folder.rootPath;

    if (entry.isDirectory) {
      const items: ContextMenuItem[] = [
        { label: 'New File', onClick: () => handleNewFile(entry.path) },
        { label: 'New Folder', onClick: () => handleNewFolder(entry.path) },
      ];
      if (!isRootFolder) {
        items.push({ label: 'Rename', onClick: () => handleRename(entry.path) });
      }
      items.push({
        label: 'Delete',
        onClick: () => handleDelete(entry.path, true),
        danger: true,
      });
      return items;
    } else {
      return [
        { label: 'Rename', onClick: () => handleRename(entry.path) },
        {
          label: 'Delete',
          onClick: () => handleDelete(entry.path, false),
          danger: true,
        },
      ];
    }
  };

  // Handle new item input at root level
  const showRootNewItemInput =
    newItemInput && newItemInput.parentPath === folder.rootPath;

  const handleRootNewItemSubmit = async (name: string) => {
    if (!newItemInput) return;
    if (newItemInput.type === 'file') {
      await createFile(newItemInput.parentPath, name);
    } else {
      await createDirectory(newItemInput.parentPath, name);
    }
    setNewItemInput(null);
  };

  if (folder.files.length === 0 && !showRootNewItemInput) {
    return (
      <div className="p-4 text-sm text-[var(--editor-text)] opacity-60 text-center">
        Empty folder
      </div>
    );
  }

  return (
    <div className="py-1">
      {showRootNewItemInput && (
        <NewItemInput
          parentPath={newItemInput.parentPath}
          type={newItemInput.type}
          level={0}
          existingNames={folder.files.map((f) => f.name)}
          onSubmit={handleRootNewItemSubmit}
          onCancel={() => setNewItemInput(null)}
        />
      )}
      {folder.files.map((entry) => (
        <FileTreeItem
          key={entry.path}
          entry={entry}
          level={0}
          rootPath={folder.rootPath}
          onContextMenu={handleContextMenu}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          dragOverPath={dragOverPath}
          renamingPath={renamingPath}
          onRenameSubmit={handleRenameSubmit}
          onRenameCancel={() => setRenamingPath(null)}
          siblingNames={folder.files.map((f) => f.name)}
          onCopyFile={handleCopyFile}
        />
      ))}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems(contextMenu.entry)}
          onClose={handleCloseContextMenu}
        />
      )}
    </div>
  );
}

export default FileTree;
