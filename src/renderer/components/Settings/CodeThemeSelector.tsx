import { useSettingsStore, CODE_THEMES } from '../../stores/settingsStore';

export function CodeThemeSelector() {
  const { codeTheme, setCodeTheme } = useSettingsStore();

  const darkThemes = CODE_THEMES.filter((t) => t.type === 'dark');
  const lightThemes = CODE_THEMES.filter((t) => t.type === 'light');

  return (
    <div className="space-y-2">
      <label
        htmlFor="code-theme-select"
        className="block text-sm font-medium text-[var(--editor-text)]"
      >
        Code Highlight Theme
      </label>
      <select
        id="code-theme-select"
        value={codeTheme}
        onChange={(e) => setCodeTheme(e.target.value)}
        className="
          w-full px-3 py-2 rounded-md text-sm
          bg-[var(--editor-bg)] text-[var(--editor-text)]
          border border-[var(--editor-border)]
          focus:outline-none focus:ring-2 focus:ring-[var(--editor-accent)] focus:border-transparent
          cursor-pointer
        "
      >
        <optgroup label="Dark Themes">
          {darkThemes.map((theme) => (
            <option key={theme.value} value={theme.value}>
              {theme.label}
            </option>
          ))}
        </optgroup>
        <optgroup label="Light Themes">
          {lightThemes.map((theme) => (
            <option key={theme.value} value={theme.value}>
              {theme.label}
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
