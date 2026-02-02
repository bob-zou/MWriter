import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface LinkDialogProps {
  isOpen: boolean;
  initialUrl?: string | null;
  onConfirm: (url: string) => void;
  onRemove?: () => void;
  onCancel: () => void;
}

export function LinkDialog({ isOpen, initialUrl, onConfirm, onRemove, onCancel }: LinkDialogProps) {
  const [url, setUrl] = useState('https://');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl || 'https://');
      // Focus input after a short delay to ensure the dialog is rendered
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [isOpen, initialUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() && url.trim() !== 'https://') {
      onConfirm(url.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="link-dialog-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="link-dialog" onKeyDown={handleKeyDown}>
        <div className="link-dialog-header">插入链接</div>
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="link-dialog-input"
          />
          <div className="link-dialog-buttons">
            {initialUrl && onRemove && (
              <button type="button" onClick={onRemove} className="link-dialog-btn remove">
                移除链接
              </button>
            )}
            <div className="link-dialog-buttons-right">
              <button type="button" onClick={onCancel} className="link-dialog-btn cancel">
                取消
              </button>
              <button type="submit" className="link-dialog-btn confirm">
                确定
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export default LinkDialog;
