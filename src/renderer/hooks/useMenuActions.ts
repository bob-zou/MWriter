import { useEffect } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { useFileStore } from '../stores/fileStore';
import { createHTMLDocument } from '../utils/htmlExport';

export function useMenuActions() {
  useEffect(() => {
    const handleMenuAction = (action: string) => {
      // Use getState() to get current state at action time
      const editorStore = useEditorStore.getState();
      const fileStore = useFileStore.getState();

      switch (action) {
        case 'newFile':
          editorStore.newFile();
          break;

        case 'openFile':
          (async () => {
            const result = await window.electronAPI.openFile();
            if (result) {
              const fileName = result.filePath.split('/').pop() || 'Untitled';
              useEditorStore.getState().openFile(result.filePath, result.content, fileName);
            }
          })();
          break;

        case 'openFolder':
          fileStore.addFolder();
          break;

        case 'save':
          editorStore.saveFile();
          break;

        case 'saveAs':
          (async () => {
            const { content } = useEditorStore.getState();
            const newPath = await window.electronAPI.saveFileAs(content);
            if (newPath) {
              const fileName = newPath.split('/').pop() || 'Untitled';
              const store = useEditorStore.getState();
              store.setFilePath(newPath);
              store.setFileName(fileName);
              store.setModified(false);
            }
          })();
          break;

        case 'exportHTML':
          (async () => {
            const { content, fileName } = useEditorStore.getState();
            const htmlContent = createHTMLDocument(
              content,
              fileName.replace(/\.(md|markdown)$/, '')
            );
            await window.electronAPI.exportHTML(htmlContent);
          })();
          break;

        case 'exportPDF':
          window.electronAPI.exportPDF();
          break;

        case 'toggleSidebar':
          editorStore.toggleSidebar();
          break;

        default:
          break;
      }
    };

    const cleanup = window.electronAPI.onMenuAction(handleMenuAction);

    return cleanup;
  }, []); // Empty dependency array - only register once
}
