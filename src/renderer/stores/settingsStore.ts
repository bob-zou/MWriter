import { create } from 'zustand';

export type AppTheme = 'light' | 'dark' | 'system';

export interface CodeThemeOption {
  value: string;
  label: string;
  type: 'dark' | 'light';
}

export const CODE_THEMES: CodeThemeOption[] = [
  // Dark themes
  { value: 'github-dark', label: 'GitHub Dark', type: 'dark' },
  { value: 'atomone-dark', label: 'Atom One Dark', type: 'dark' },
  { value: 'vscode-dark', label: 'VS Code Dark', type: 'dark' },
  { value: 'nord', label: 'Nord', type: 'dark' },
  { value: 'dracula', label: 'Dracula', type: 'dark' },
  { value: 'one-dark', label: 'One Dark', type: 'dark' },
  // Light themes
  { value: 'github-light', label: 'GitHub Light', type: 'light' },
  { value: 'atomone-light', label: 'Atom One Light', type: 'light' },
  { value: 'xcode-light', label: 'Xcode Light', type: 'light' },
  { value: 'xcode-dark', label: 'Xcode Dark', type: 'dark' },
];

export interface SettingsState {
  appTheme: AppTheme;
  codeTheme: string;
  isSettingsOpen: boolean;
  isInitialized: boolean;

  // Actions
  initializeSettings: () => Promise<void>;
  setAppTheme: (theme: AppTheme) => void;
  setCodeTheme: (theme: string) => void;
  openSettings: () => void;
  closeSettings: () => void;
  toggleSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()((set, get) => ({
  appTheme: 'light',
  codeTheme: 'github-light',
  isSettingsOpen: false,
  isInitialized: false,

  initializeSettings: async () => {
    if (get().isInitialized) return;

    try {
      const settings = await window.electronAPI.loadSettings();
      set({
        appTheme: settings.appTheme,
        codeTheme: settings.codeTheme,
        isInitialized: true,
      });
    } catch (error) {
      console.error('Failed to load settings:', error);
      set({ isInitialized: true });
    }
  },

  setAppTheme: (appTheme) => {
    set({ appTheme });
    window.electronAPI.updateSettings({ appTheme });
  },

  setCodeTheme: (codeTheme) => {
    set({ codeTheme });
    window.electronAPI.updateSettings({ codeTheme });
  },

  openSettings: () => set({ isSettingsOpen: true }),
  closeSettings: () => set({ isSettingsOpen: false }),
  toggleSettings: () => set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),
}));
