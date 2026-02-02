import { useSettingsStore, AppTheme } from '../../stores/settingsStore';

const THEME_OPTIONS: { value: AppTheme; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
  { value: 'system', label: 'System', icon: '💻' },
];

export function ThemeSelector() {
  const { appTheme, setAppTheme } = useSettingsStore();

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[var(--editor-text)]">
        App Theme
      </label>
      <div className="flex gap-2">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => setAppTheme(option.value)}
            className={`
              flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors
              border
              ${
                appTheme === option.value
                  ? 'bg-[var(--editor-accent)] text-white border-[var(--editor-accent)]'
                  : 'bg-[var(--editor-bg)] text-[var(--editor-text)] border-[var(--editor-border)] hover:bg-[var(--editor-highlight)]'
              }
            `}
          >
            <span className="mr-1">{option.icon}</span>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
