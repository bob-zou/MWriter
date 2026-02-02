import { useEffect, useCallback } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { ThemeSelector } from './ThemeSelector';
import { CodeThemeSelector } from './CodeThemeSelector';

export function SettingsModal() {
  const { isSettingsOpen, closeSettings } = useSettingsStore();

  // Handle Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSettingsOpen) {
        closeSettings();
      }
    },
    [isSettingsOpen, closeSettings]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!isSettingsOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={closeSettings}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative z-10 w-full max-w-md mx-4 bg-[var(--editor-sidebar)] border border-[var(--editor-border)] rounded-lg shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--editor-border)]">
          <h2 className="text-lg font-semibold text-[var(--editor-text)]">
            Settings
          </h2>
          <button
            onClick={closeSettings}
            className="p-1 rounded-md text-[var(--editor-text)] opacity-60 hover:opacity-100 hover:bg-[var(--editor-highlight)] transition-colors"
            aria-label="Close settings"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          <ThemeSelector />
          <CodeThemeSelector />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--editor-border)]">
          <p className="text-xs text-[var(--editor-text)] opacity-50">
            Settings are saved automatically
          </p>
        </div>
      </div>
    </div>
  );
}
