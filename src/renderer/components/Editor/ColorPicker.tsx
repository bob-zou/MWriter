import { useEffect, useRef } from 'react';

interface ColorPickerProps {
  currentColor?: string | null;
  onColorSelect: (color: string | null) => void;
  onClose: () => void;
}

const PRESET_COLORS = [
  // Row 1 - Grayscale
  '#000000', '#434343', '#666666', '#999999', '#cccccc', '#ffffff',
  // Row 2 - Primary colors
  '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#0000ff',
  // Row 3 - Secondary colors
  '#9900ff', '#ff00ff', '#ff6666', '#ffcc66', '#ffff66', '#66ff66',
  // Row 4 - Pastels
  '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#cfe2f3',
];

export function ColorPicker({ currentColor, onColorSelect, onClose }: ColorPickerProps) {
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
    <div ref={ref} className="color-picker-popup">
      <div className="color-grid">
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            className={`color-swatch ${currentColor === color ? 'active' : ''}`}
            style={{ backgroundColor: color }}
            title={color}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onColorSelect(color);
            }}
          />
        ))}
      </div>
      <button
        className="clear-color-btn"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onColorSelect(null);
        }}
      >
        清除颜色
      </button>
    </div>
  );
}

export default ColorPicker;
