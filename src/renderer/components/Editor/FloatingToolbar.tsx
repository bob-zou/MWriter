import { useCallback, useEffect, useRef, useState } from 'react';
import { useInstance } from '@milkdown/react';
import { editorViewCtx } from '@milkdown/kit/core';
import {
  toggleStrongCommand,
  toggleEmphasisCommand,
  toggleInlineCodeCommand,
  toggleLinkCommand,
} from '@milkdown/kit/preset/commonmark';
import { toggleStrikethroughCommand } from '@milkdown/kit/preset/gfm';
import { callCommand } from '@milkdown/kit/utils';
import { ColorPicker } from './ColorPicker';
import { FontSizePicker } from './FontSizePicker';
import { Tooltip } from './Tooltip';
import { LinkDialog } from './LinkDialog';
import {
  setTextColorCommand,
  setBackgroundColorCommand,
  setFontSizeCommand,
} from './marks';

type PickerType = 'text' | 'bg' | 'size' | null;

export function FloatingToolbar() {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [visible, setVisible] = useState(false);
  const [activePicker, setActivePicker] = useState<PickerType>(null);
  const [currentTextColor, setCurrentTextColor] = useState<string | null>(null);
  const [currentBgColor, setCurrentBgColor] = useState<string | null>(null);
  const [currentFontSize, setCurrentFontSize] = useState<string | null>(null);
  const [currentLinkUrl, setCurrentLinkUrl] = useState<string | null>(null);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [loading, getEditor] = useInstance();

  const updatePosition = useCallback(() => {
    if (loading) return;

    const editor = getEditor();
    if (!editor) return;

    try {
      const view = editor.ctx.get(editorViewCtx);
      const { selection } = view.state;
      const { empty, from, to } = selection;

      if (empty || from === to) {
        setVisible(false);
        setActivePicker(null);
        return;
      }

      // Check if there's actual text selected
      const text = view.state.doc.textBetween(from, to, '');
      if (text.length === 0) {
        setVisible(false);
        setActivePicker(null);
        return;
      }

      // Check if selection is inside a code block - don't show toolbar
      const domAtPos = view.domAtPos(from);
      const domNode = domAtPos.node;
      if (domNode) {
        const element = domNode instanceof Element ? domNode : domNode.parentElement;
        if (element?.closest('.milkdown-code-block, .cm-editor')) {
          setVisible(false);
          setActivePicker(null);
          return;
        }
      }

      // Get current marks at selection
      const marks = view.state.storedMarks || view.state.selection.$from.marks();
      const textColorMark = marks.find((m) => m.type.name === 'textColor');
      const bgColorMark = marks.find((m) => m.type.name === 'backgroundColor');
      const fontSizeMark = marks.find((m) => m.type.name === 'fontSize');

      // Check for link mark across the entire selection range
      let linkHref: string | null = null;
      view.state.doc.nodesBetween(from, to, (node) => {
        if (node.marks) {
          const linkMark = node.marks.find((m) => m.type.name === 'link');
          if (linkMark) {
            linkHref = linkMark.attrs.href;
            return false; // Stop iteration once found
          }
        }
      });

      setCurrentTextColor(textColorMark?.attrs.color || null);
      setCurrentBgColor(bgColorMark?.attrs.color || null);
      setCurrentFontSize(fontSizeMark?.attrs.size || null);
      setCurrentLinkUrl(linkHref);

      // Get selection coordinates
      const start = view.coordsAtPos(from);
      const end = view.coordsAtPos(to);

      // Get editor container for relative positioning
      const editorDom = view.dom.closest('.wysiwyg-editor');
      if (!editorDom) {
        setVisible(false);
        return;
      }

      const editorRect = editorDom.getBoundingClientRect();
      const scrollTop = editorDom.scrollTop;
      const scrollLeft = editorDom.scrollLeft;
      const toolbarHeight = 40;
      const toolbarWidth = toolbarRef.current?.offsetWidth || 280;
      const padding = 8;

      // Calculate position relative to editor content (accounting for scroll)
      // coordsAtPos returns viewport coordinates, we need to convert to editor-relative
      let top = start.top - editorRect.top + scrollTop - toolbarHeight - padding;
      let left = (start.left + end.left) / 2 - editorRect.left + scrollLeft;

      // Ensure toolbar doesn't overflow left edge
      const minLeft = toolbarWidth / 2 + padding + scrollLeft;
      if (left < minLeft) {
        left = minLeft;
      }

      // Ensure toolbar doesn't overflow right edge
      const maxLeft = editorRect.width - toolbarWidth / 2 - padding + scrollLeft;
      if (left > maxLeft) {
        left = maxLeft;
      }

      // If toolbar would be above visible scroll area, show it below selection
      const minTop = scrollTop + padding;
      if (top < minTop) {
        top = end.bottom - editorRect.top + scrollTop + padding;
      }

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

    const handleSelectionChange = () => {
      requestAnimationFrame(updatePosition);
    };

    // Use DOM event listeners for selection changes
    document.addEventListener('selectionchange', handleSelectionChange);
    view.dom.addEventListener('mouseup', handleSelectionChange);
    view.dom.addEventListener('keyup', handleSelectionChange);

    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      view.dom.removeEventListener('mouseup', handleSelectionChange);
      view.dom.removeEventListener('keyup', handleSelectionChange);
    };
  }, [loading, getEditor, updatePosition]);

  const runCommand = useCallback(
    (commandKey: unknown) => {
      const editor = getEditor();
      if (!editor) return;

      try {
        editor.action(callCommand(commandKey as Parameters<typeof callCommand>[0]));
        // Keep focus on editor
        const view = editor.ctx.get(editorViewCtx);
        view.focus();
        // Update toolbar position after command
        requestAnimationFrame(updatePosition);
      } catch (e) {
        console.error('Command failed:', e);
      }
    },
    [getEditor, updatePosition]
  );

  const runCommandWithPayload = useCallback(
    <T,>(commandKey: unknown, payload: T) => {
      const editor = getEditor();
      if (!editor) return;

      try {
        editor.action(
          callCommand(commandKey as Parameters<typeof callCommand>[0], payload)
        );
        // Keep focus on editor
        const view = editor.ctx.get(editorViewCtx);
        view.focus();
        // Update toolbar position after command
        requestAnimationFrame(updatePosition);
      } catch (e) {
        console.error('Command with payload failed:', e);
      }
    },
    [getEditor, updatePosition]
  );

  const handleTextColor = useCallback(
    (color: string | null) => {
      runCommandWithPayload(setTextColorCommand.key, color);
      setCurrentTextColor(color);
      setActivePicker(null);
    },
    [runCommandWithPayload]
  );

  const handleBgColor = useCallback(
    (color: string | null) => {
      runCommandWithPayload(setBackgroundColorCommand.key, color);
      setCurrentBgColor(color);
      setActivePicker(null);
    },
    [runCommandWithPayload]
  );

  const handleFontSize = useCallback(
    (size: string | null) => {
      runCommandWithPayload(setFontSizeCommand.key, size);
      setCurrentFontSize(size);
      setActivePicker(null);
    },
    [runCommandWithPayload]
  );

  const handleLinkClick = useCallback(() => {
    setShowLinkDialog(true);
  }, []);

  const handleLinkConfirm = useCallback(
    (url: string) => {
      runCommandWithPayload(toggleLinkCommand.key, { href: url });
      setShowLinkDialog(false);
    },
    [runCommandWithPayload]
  );

  const handleLinkCancel = useCallback(() => {
    setShowLinkDialog(false);
    // Restore focus to editor
    const editor = getEditor();
    if (editor) {
      const view = editor.ctx.get(editorViewCtx);
      view.focus();
    }
  }, [getEditor]);

  const handleLinkRemove = useCallback(() => {
    const editor = getEditor();
    if (!editor) return;

    try {
      const view = editor.ctx.get(editorViewCtx);
      const { from, to } = view.state.selection;
      const linkMarkType = view.state.schema.marks.link;

      if (linkMarkType) {
        const tr = view.state.tr.removeMark(from, to, linkMarkType);
        view.dispatch(tr);
        view.focus();
      }
    } catch (e) {
      console.error('Failed to remove link:', e);
    }

    setCurrentLinkUrl(null);
    setShowLinkDialog(false);
  }, [getEditor]);

  const buttons = [
    {
      icon: 'B',
      title: '粗体 (Cmd+B)',
      commandKey: toggleStrongCommand.key,
      className: 'font-bold',
    },
    {
      icon: 'I',
      title: '斜体 (Cmd+I)',
      commandKey: toggleEmphasisCommand.key,
      className: 'italic',
    },
    {
      icon: 'S',
      title: '删除线',
      commandKey: toggleStrikethroughCommand.key,
      className: 'line-through',
    },
  ];

  // Link icon SVG
  const LinkIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );

  if (!visible || !position) return null;

  return (
    <div
      ref={toolbarRef}
      className="floating-toolbar"
      style={{
        position: 'absolute',
        top: position.top,
        left: position.left,
        transform: 'translateX(-50%)',
      }}
    >
      {/* Existing format buttons */}
      {buttons.map((btn, index) => (
        <Tooltip key={index} content={btn.title}>
          <button
            className={`toolbar-btn ${btn.className}`}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              runCommand(btn.commandKey);
            }}
          >
            {btn.icon}
          </button>
        </Tooltip>
      ))}

      {/* Link button */}
      <Tooltip content="链接">
        <button
          className="toolbar-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleLinkClick();
          }}
        >
          <LinkIcon />
        </button>
      </Tooltip>

      {/* Inline code button */}
      <Tooltip content="行内代码">
        <button
          className="toolbar-btn font-mono text-xs"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            runCommand(toggleInlineCodeCommand.key);
          }}
        >
          &lt;<span style={{ fontSize: '10px' }}>/</span>&gt;
        </button>
      </Tooltip>

      {/* Link Dialog */}
      <LinkDialog
        isOpen={showLinkDialog}
        initialUrl={currentLinkUrl}
        onConfirm={handleLinkConfirm}
        onRemove={handleLinkRemove}
        onCancel={handleLinkCancel}
      />

      <div className="toolbar-divider" />

      {/* Text Color button */}
      <div className="toolbar-btn-wrapper">
        <Tooltip content="文字颜色">
          <button
            className="toolbar-btn text-color-btn"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActivePicker(activePicker === 'text' ? null : 'text');
            }}
          >
            <span className="text-color-icon">A</span>
            <span
              className="color-indicator"
              style={{ backgroundColor: currentTextColor || 'var(--editor-text)' }}
            />
          </button>
        </Tooltip>
        {activePicker === 'text' && (
          <ColorPicker
            currentColor={currentTextColor}
            onColorSelect={handleTextColor}
            onClose={() => setActivePicker(null)}
          />
        )}
      </div>

      {/* Background Color button */}
      <div className="toolbar-btn-wrapper">
        <Tooltip content="背景颜色">
          <button
            className="toolbar-btn bg-color-btn"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActivePicker(activePicker === 'bg' ? null : 'bg');
            }}
          >
            <span
              className="highlight-icon"
              style={{ backgroundColor: currentBgColor || 'transparent' }}
            >
              H
            </span>
          </button>
        </Tooltip>
        {activePicker === 'bg' && (
          <ColorPicker
            currentColor={currentBgColor}
            onColorSelect={handleBgColor}
            onClose={() => setActivePicker(null)}
          />
        )}
      </div>

      {/* Font Size button */}
      <div className="toolbar-btn-wrapper">
        <Tooltip content="字体大小">
          <button
            className="toolbar-btn font-size-btn"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActivePicker(activePicker === 'size' ? null : 'size');
            }}
          >
            T<span className="size-arrow">↕</span>
          </button>
        </Tooltip>
        {activePicker === 'size' && (
          <FontSizePicker
            currentSize={currentFontSize}
            onSizeSelect={handleFontSize}
            onClose={() => setActivePicker(null)}
          />
        )}
      </div>
    </div>
  );
}

export default FloatingToolbar;
