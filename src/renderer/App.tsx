import { useEffect, Suspense, lazy } from 'react';
import { Sidebar } from './components/Sidebar';
import { TitleBar } from './components/Layout';
import { SettingsModal } from './components/Settings';
import { useTheme } from './hooks/useTheme';
import { useMenuActions } from './hooks/useMenuActions';
import { useEditorStore } from './stores/editorStore';
import { useSettingsStore } from './stores/settingsStore';
import { useFileStore } from './stores/fileStore';
import './styles/globals.css';

// Lazy load the heavy editor component
const EditorContainer = lazy(() => import('./components/Editor/EditorContainer'));

function App() {
  // Initialize settings, file store, and editor from ~/.MWriter/setting.json
  const initializeSettings = useSettingsStore((state) => state.initializeSettings);
  const initializeFileStore = useFileStore((state) => state.initializeFileStore);
  const initializeEditor = useEditorStore((state) => state.initializeEditor);
  const isSettingsInitialized = useSettingsStore((state) => state.isInitialized);

  useEffect(() => {
    const init = async () => {
      await initializeSettings();
      await initializeFileStore();
      await initializeEditor();
    };
    init();
  }, [initializeSettings, initializeFileStore, initializeEditor]);

  // Initialize theme and menu actions
  useTheme();
  useMenuActions();

  // Get UI state
  const { showSidebar, fileName, isModified } = useEditorStore();
  const openSettings = useSettingsStore((state) => state.openSettings);

  // Update document title based on file state
  useEffect(() => {
    document.title = `${isModified ? '• ' : ''}${fileName} - MWriter`;
  }, [fileName, isModified]);

  // Listen for Cmd+, to open settings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        openSettings();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSettings]);

  // Show loading state while initializing
  if (!isSettingsInitialized) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[var(--editor-bg)]">
        <div className="text-[var(--editor-text)] opacity-60">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-[var(--editor-bg)]">
      {/* Title bar */}
      <TitleBar />

      {/* Settings modal */}
      <SettingsModal />

      {/* Main content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {showSidebar && (
          <aside className="w-64 border-r border-[var(--editor-border)] flex-shrink-0">
            <Sidebar />
          </aside>
        )}

        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          <Suspense fallback={
            <div className="h-full w-full flex items-center justify-center bg-[var(--editor-bg)]">
              <div className="text-[var(--editor-text)] opacity-60">Loading editor...</div>
            </div>
          }>
            <EditorContainer />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

export default App;
