import { useCallback, useEffect, useState } from 'react';
import { useInstance } from '@milkdown/react';
import { editorViewCtx } from '@milkdown/kit/core';
import {
  addRowBeforeCommand,
  addRowAfterCommand,
  addColBeforeCommand,
  addColAfterCommand,
  setAlignCommand,
  goToNextTableCellCommand,
  goToPrevTableCellCommand,
} from '@milkdown/kit/preset/gfm';
import { callCommand } from '@milkdown/kit/utils';
import { deleteRow, deleteColumn, deleteTable } from 'prosemirror-tables';
import { Tooltip } from './Tooltip';

export function TableToolbar() {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [visible, setVisible] = useState(false);
  const [isInHeaderRow, setIsInHeaderRow] = useState(false);
  const [loading, getEditor] = useInstance();

  const updatePosition = useCallback(() => {
    if (loading) return;
    const editor = getEditor();
    if (!editor) return;

    try {
      const view = editor.ctx.get(editorViewCtx);
      const { $from } = view.state.selection;

      // Find table node in ancestors
      let tableNode = null;
      let tablePos = -1;
      for (let d = $from.depth; d > 0; d--) {
        const node = $from.node(d);
        if (node.type.name === 'table') {
          tableNode = node;
          tablePos = $from.before(d);
          break;
        }
      }

      if (!tableNode || tablePos < 0) {
        setVisible(false);
        return;
      }

      // Check if cursor is in header row (first row with table_header cells)
      let inHeader = false;
      for (let d = $from.depth; d > 0; d--) {
        const node = $from.node(d);
        // Check if current cell is a header cell
        if (node.type.name === 'table_header') {
          inHeader = true;
          break;
        }
        // Stop checking once we reach table level
        if (node.type.name === 'table') {
          break;
        }
      }
      setIsInHeaderRow(inHeader);

      // Get table DOM element position
      const tableDOM = view.nodeDOM(tablePos) as HTMLElement;
      if (!tableDOM) {
        setVisible(false);
        return;
      }

      const editorDom = view.dom.closest('.wysiwyg-editor');
      if (!editorDom) {
        setVisible(false);
        return;
      }

      const editorRect = editorDom.getBoundingClientRect();
      const tableRect = tableDOM.getBoundingClientRect();
      const scrollTop = editorDom.scrollTop;
      const scrollLeft = editorDom.scrollLeft;

      // Position toolbar above the table, centered horizontally
      const top = tableRect.top - editorRect.top + scrollTop - 44;
      const left = tableRect.left - editorRect.left + scrollLeft + tableRect.width / 2;

      setPosition({ top, left });
      setVisible(true);
    } catch {
      setVisible(false);
    }
  }, [loading, getEditor]);

  // Listen for selection changes
  useEffect(() => {
    if (loading) return;
    const editor = getEditor();
    if (!editor) return;

    const view = editor.ctx.get(editorViewCtx);
    const handleSelectionChange = () => requestAnimationFrame(updatePosition);

    document.addEventListener('selectionchange', handleSelectionChange);
    view.dom.addEventListener('mouseup', handleSelectionChange);
    view.dom.addEventListener('keyup', handleSelectionChange);

    // Initial check - use requestAnimationFrame to avoid setState in effect
    requestAnimationFrame(updatePosition);

    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      view.dom.removeEventListener('mouseup', handleSelectionChange);
      view.dom.removeEventListener('keyup', handleSelectionChange);
    };
  }, [loading, getEditor, updatePosition]);

  // Handle Tab key navigation in tables
  useEffect(() => {
    if (loading) return;
    const editor = getEditor();
    if (!editor) return;

    const view = editor.ctx.get(editorViewCtx);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      const { $from } = view.state.selection;
      // Check if we're in a table
      for (let d = $from.depth; d > 0; d--) {
        if ($from.node(d).type.name === 'table') {
          e.preventDefault();
          e.stopPropagation();
          try {
            if (e.shiftKey) {
              editor.action(callCommand(goToPrevTableCellCommand.key));
            } else {
              editor.action(callCommand(goToNextTableCellCommand.key));
            }
          } catch (err) {
            console.error('Table navigation failed:', err);
          }
          return;
        }
      }
    };

    view.dom.addEventListener('keydown', handleKeyDown);
    return () => {
      view.dom.removeEventListener('keydown', handleKeyDown);
    };
  }, [loading, getEditor]);

  const runCommand = useCallback(
    (commandKey: unknown, payload?: unknown) => {
      const editor = getEditor();
      if (!editor) return;
      try {
        if (payload !== undefined) {
          editor.action(callCommand(commandKey as Parameters<typeof callCommand>[0], payload));
        } else {
          editor.action(callCommand(commandKey as Parameters<typeof callCommand>[0]));
        }
        const view = editor.ctx.get(editorViewCtx);
        view.focus();
        requestAnimationFrame(updatePosition);
      } catch (e) {
        console.error('Table command failed:', e);
      }
    },
    [getEditor, updatePosition]
  );

  const handleDeleteRow = useCallback(() => {
    const editor = getEditor();
    if (!editor) return;
    try {
      const view = editor.ctx.get(editorViewCtx);
      deleteRow(view.state, view.dispatch);
      view.focus();
      requestAnimationFrame(updatePosition);
    } catch (e) {
      console.error('Delete row failed:', e);
    }
  }, [getEditor, updatePosition]);

  const handleDeleteCol = useCallback(() => {
    const editor = getEditor();
    if (!editor) return;
    try {
      const view = editor.ctx.get(editorViewCtx);
      deleteColumn(view.state, view.dispatch);
      view.focus();
      requestAnimationFrame(updatePosition);
    } catch (e) {
      console.error('Delete column failed:', e);
    }
  }, [getEditor, updatePosition]);

  const handleDeleteTable = useCallback(() => {
    const editor = getEditor();
    if (!editor) return;
    try {
      const view = editor.ctx.get(editorViewCtx);
      deleteTable(view.state, view.dispatch);
      view.focus();
    } catch (e) {
      console.error('Delete table failed:', e);
    }
  }, [getEditor]);

  if (!visible || !position) return null;

  return (
    <div
      className="table-toolbar"
      style={{
        position: 'absolute',
        top: position.top,
        left: position.left,
        transform: 'translateX(-50%)',
      }}
    >
      {/* Row operations */}
      <Tooltip content={isInHeaderRow ? "标题行上方不可插入" : "上方插入行"}>
        <button
          className={`table-btn ${isInHeaderRow ? 'table-btn-disabled' : ''}`}
          disabled={isInHeaderRow}
          onMouseDown={(e) => {
            e.preventDefault();
            if (!isInHeaderRow) {
              runCommand(addRowBeforeCommand.key);
            }
          }}
        >
          <RowUpIcon />
        </button>
      </Tooltip>
      <Tooltip content="下方插入行">
        <button
          className="table-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand(addRowAfterCommand.key);
          }}
        >
          <RowDownIcon />
        </button>
      </Tooltip>

      <div className="table-divider" />

      {/* Column operations */}
      <Tooltip content="左侧插入列">
        <button
          className="table-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand(addColBeforeCommand.key);
          }}
        >
          <ColLeftIcon />
        </button>
      </Tooltip>
      <Tooltip content="右侧插入列">
        <button
          className="table-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand(addColAfterCommand.key);
          }}
        >
          <ColRightIcon />
        </button>
      </Tooltip>

      <div className="table-divider" />

      {/* Alignment */}
      <Tooltip content="左对齐">
        <button
          className="table-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand(setAlignCommand.key, 'left');
          }}
        >
          <AlignLeftIcon />
        </button>
      </Tooltip>
      <Tooltip content="居中">
        <button
          className="table-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand(setAlignCommand.key, 'center');
          }}
        >
          <AlignCenterIcon />
        </button>
      </Tooltip>
      <Tooltip content="右对齐">
        <button
          className="table-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand(setAlignCommand.key, 'right');
          }}
        >
          <AlignRightIcon />
        </button>
      </Tooltip>

      <div className="table-divider" />

      {/* Delete operations */}
      <Tooltip content={isInHeaderRow ? "标题行不可删除" : "删除行"}>
        <button
          className={`table-btn ${isInHeaderRow ? 'table-btn-disabled' : 'table-btn-danger'}`}
          disabled={isInHeaderRow}
          onMouseDown={(e) => {
            e.preventDefault();
            if (!isInHeaderRow) {
              handleDeleteRow();
            }
          }}
        >
          <DeleteRowIcon />
        </button>
      </Tooltip>
      <Tooltip content="删除列">
        <button
          className="table-btn table-btn-danger"
          onMouseDown={(e) => {
            e.preventDefault();
            handleDeleteCol();
          }}
        >
          <DeleteColIcon />
        </button>
      </Tooltip>
      <Tooltip content="删除表格">
        <button
          className="table-btn table-btn-danger"
          onMouseDown={(e) => {
            e.preventDefault();
            handleDeleteTable();
          }}
        >
          <DeleteTableIcon />
        </button>
      </Tooltip>
    </div>
  );
}

// SVG Icons
function RowUpIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="12" y1="7" x2="12" y2="3" />
      <polyline points="9 6 12 3 15 6" />
    </svg>
  );
}

function RowDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="12" y1="17" x2="12" y2="21" />
      <polyline points="9 18 12 21 15 18" />
    </svg>
  );
}

function ColLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <line x1="7" y1="12" x2="3" y2="12" />
      <polyline points="6 9 3 12 6 15" />
    </svg>
  );
}

function ColRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <line x1="17" y1="12" x2="21" y2="12" />
      <polyline points="18 9 21 12 18 15" />
    </svg>
  );
}

function AlignLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="15" y2="12" />
      <line x1="3" y1="18" x2="18" y2="18" />
    </svg>
  );
}

function AlignCenterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="6" y1="12" x2="18" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

function AlignRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="9" y1="12" x2="21" y2="12" />
      <line x1="6" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function DeleteRowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="8" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="8" y2="15" />
    </svg>
  );
}

function DeleteColIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <line x1="9" y1="8" x2="15" y2="16" />
      <line x1="15" y1="8" x2="9" y2="16" />
    </svg>
  );
}

function DeleteTableIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

export default TableToolbar;
