import { useEffect, useRef } from 'react';

interface FontSizePickerProps {
  currentSize?: string | null;
  onSizeSelect: (size: string | null) => void;
  onClose: () => void;
}

const FONT_SIZES = [
  { label: '小', value: '12px' },
  { label: '正常', value: '16px' },
  { label: '大', value: '20px' },
  { label: '特大', value: '24px' },
  { label: '超大', value: '32px' },
];

export function FontSizePicker({ currentSize, onSizeSelect, onClose }: FontSizePickerProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return (
    <div ref={ref} className="font-size-picker-popup">
      {FONT_SIZES.map(({ label, value }) => (
        <button
          key={value}
          className={`font-size-option ${currentSize === value ? 'active' : ''}`}
          style={{ fontSize: value }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSizeSelect(value);
          }}
        >
          {label} ({value})
        </button>
      ))}
      <button
        className="reset-size-btn"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSizeSelect(null);
        }}
      >
        重置大小
      </button>
    </div>
  );
}

export default FontSizePicker;
