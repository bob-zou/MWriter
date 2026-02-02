import { useEditorStore } from '../../stores/editorStore';
import { useSettingsStore } from '../../stores/settingsStore';

export function TitleBar() {
  const { fileName, isModified } = useEditorStore();
  const openSettings = useSettingsStore((state) => state.openSettings);

  return (
    <header
      className="h-10 flex items-center justify-center bg-[var(--editor-sidebar)] border-b border-[var(--editor-border)] select-none relative"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* macOS traffic lights area */}
      <div className="absolute left-0 w-20" />

      {/* Title */}
      <h1 className="text-sm font-medium text-[var(--editor-text)]">
        {fileName}
        {isModified && <span className="ml-1 opacity-60">•</span>}
      </h1>

      {/* Settings button */}
      <button
        onClick={openSettings}
        className="absolute right-3 p-1.5 rounded-md text-[var(--editor-text)] opacity-60 hover:opacity-100 hover:bg-[var(--editor-highlight)] transition-colors"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        aria-label="Open settings"
        title="Settings (⌘,)"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </header>
  );
}

export default TitleBar;
