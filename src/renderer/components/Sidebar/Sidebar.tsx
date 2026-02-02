import { useState } from 'react';
import { FileTree } from './FileTree';
import { useFileStore, FolderEntry } from '../../stores/fileStore';
import { Tooltip } from '../Editor/Tooltip';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { ChevronRightIcon, FolderIcon, FolderOpenIcon, CloseIcon } from '../Icons';

interface FolderHeaderProps {
  folder: FolderEntry;
  onToggleExpand: () => void;
  onRemove: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

function FolderHeader({ folder, onToggleExpand, onRemove, onContextMenu }: FolderHeaderProps) {
  return (
    <div
      className="flex items-center justify-between px-2 py-1.5 border-b border-[var(--editor-border)] hover:bg-[var(--editor-highlight)] transition-colors"
      onContextMenu={onContextMenu}
    >
      <button
        onClick={onToggleExpand}
        className="flex items-center gap-1 flex-1 text-left"
      >
        <ChevronRightIcon
          className={`opacity-60 transition-transform duration-150 flex-shrink-0 ${
            folder.isExpanded ? 'rotate-90' : ''
          }`}
        />
        <FolderIcon
          isOpen={folder.isExpanded}
          className="text-[var(--editor-accent)] flex-shrink-0"
        />
        <span className="text-sm font-medium text-[var(--editor-text)] truncate">
          {folder.name}
        </span>
      </button>
      <Tooltip content="关闭文件夹">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="p-1 rounded hover:bg-[var(--editor-highlight)] text-[var(--editor-text)] opacity-60 hover:opacity-100 transition-opacity"
        >
          <CloseIcon />
        </button>
      </Tooltip>
    </div>
  );
}

export function Sidebar() {
  const { folders, addFolder, removeFolder, toggleFolderExpand, setNewItemInput } =
    useFileStore();

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    folder: FolderEntry;
  } | null>(null);

  const handleFolderContextMenu = (e: React.MouseEvent, folder: FolderEntry) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, folder });
  };

  const handleCloseContextMenu = () => {
    setContextMenu(null);
  };

  const handleNewFile = (rootPath: string) => {
    // Ensure folder is expanded
    const folder = folders.find((f) => f.rootPath === rootPath);
    if (folder && !folder.isExpanded) {
      toggleFolderExpand(rootPath);
    }
    setNewItemInput({ parentPath: rootPath, type: 'file' });
  };

  const handleNewFolder = (rootPath: string) => {
    // Ensure folder is expanded
    const folder = folders.find((f) => f.rootPath === rootPath);
    if (folder && !folder.isExpanded) {
      toggleFolderExpand(rootPath);
    }
    setNewItemInput({ parentPath: rootPath, type: 'folder' });
  };

  const getContextMenuItems = (folder: FolderEntry): ContextMenuItem[] => {
    return [
      { label: 'New File', onClick: () => handleNewFile(folder.rootPath) },
      { label: 'New Folder', onClick: () => handleNewFolder(folder.rootPath) },
    ];
  };

  return (
    <div className="h-full flex flex-col bg-[var(--editor-sidebar)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--editor-border)]">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--editor-text)] opacity-60">
          Explorer
        </span>
        <Tooltip content="打开文件夹">
          <button
            onClick={addFolder}
            className="p-1 rounded hover:bg-[var(--editor-highlight)] text-[var(--editor-text)] opacity-60 hover:opacity-100 transition-opacity"
          >
            <FolderOpenIcon />
          </button>
        </Tooltip>
      </div>

      {/* Folder list */}
      <div className="flex-1 overflow-auto">
        {folders.length > 0 ? (
          folders.map((folder) => (
            <div key={folder.rootPath}>
              <FolderHeader
                folder={folder}
                onToggleExpand={() => toggleFolderExpand(folder.rootPath)}
                onRemove={() => removeFolder(folder.rootPath)}
                onContextMenu={(e) => handleFolderContextMenu(e, folder)}
              />
              {folder.isExpanded && <FileTree folder={folder} />}
            </div>
          ))
        ) : (
          <div className="p-4 text-sm text-[var(--editor-text)] opacity-60 text-center">
            No folder opened
          </div>
        )}
      </div>

      {/* Action button when no folder is open */}
      {folders.length === 0 && (
        <div className="p-4">
          <button
            onClick={addFolder}
            className="w-full py-2 px-3 text-sm rounded bg-[var(--editor-accent)] text-white hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <FolderOpenIcon />
            打开文件夹
          </button>
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems(contextMenu.folder)}
          onClose={handleCloseContextMenu}
        />
      )}
    </div>
  );
}

export default Sidebar;
