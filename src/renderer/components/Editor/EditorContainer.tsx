import { lazy, Suspense } from 'react';

// Lazy load WysiwygEditor to reduce initial bundle size
const WysiwygEditor = lazy(() => import('./WysiwygEditor'));

function EditorLoading() {
  return (
    <div className="h-full w-full flex items-center justify-center bg-[var(--editor-bg)]">
      <div className="text-[var(--editor-text)] opacity-50">Loading editor...</div>
    </div>
  );
}

export function EditorContainer() {
  return (
    <Suspense fallback={<EditorLoading />}>
      <WysiwygEditor />
    </Suspense>
  );
}

export default EditorContainer;
