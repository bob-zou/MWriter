import { useEffect, useRef, useState, useMemo } from 'react';
import { Editor, rootCtx, defaultValueCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { history } from '@milkdown/kit/plugin/history';
import { trailing } from '@milkdown/plugin-trailing';
import { upload, uploadConfig } from '@milkdown/plugin-upload';
import { Milkdown, MilkdownProvider, useEditor } from '@milkdown/react';
import { listener, listenerCtx } from '@milkdown/plugin-listener';
import { useEditorStore } from '../../stores/editorStore';
import { replaceAll } from '@milkdown/kit/utils';
import { FloatingToolbar } from './FloatingToolbar';
import { TableToolbar } from './TableToolbar';
import type { Ctx } from '@milkdown/ctx';
import type { Schema } from '@milkdown/prose/model';

// Code block component with language selector
import { codeBlockComponent, codeBlockConfig } from '@milkdown/components/code-block';
import { defaultKeymap, indentWithTab } from '@codemirror/commands';
import { keymap } from '@codemirror/view';
import { indentUnit } from '@codemirror/language';
import { basicSetup } from 'codemirror';
// Only import the default theme, others will be loaded dynamically
import { githubLight } from '@uiw/codemirror-theme-github';
import { useSettingsStore } from '../../stores/settingsStore';
import {
  textColorAttr,
  textColorSchema,
  setTextColorCommand,
  backgroundColorAttr,
  backgroundColorSchema,
  setBackgroundColorCommand,
  fontSizeAttr,
  fontSizeSchema,
  setFontSizeCommand,
} from './marks';

import './WysiwygEditor.css';

// Common languages for code blocks (lazy loaded on demand)
import type { LanguageDescription } from '@codemirror/language';

// Only load common languages to reduce initial bundle size
const commonLanguages: LanguageDescription[] = [];
let languagesLoaded = false;

async function loadLanguages() {
  if (languagesLoaded) return commonLanguages;
  const { languages } = await import('@codemirror/language-data');
  // Filter to common languages
  const commonLangNames = [
    'javascript', 'typescript', 'jsx', 'tsx', 'python', 'java', 'go', 'rust',
    'c', 'cpp', 'csharp', 'php', 'ruby', 'swift', 'kotlin', 'sql', 'html',
    'css', 'json', 'yaml', 'xml', 'markdown', 'shell', 'bash', 'dockerfile'
  ];
  commonLanguages.push(...languages.filter(lang =>
    commonLangNames.some(name => lang.name.toLowerCase().includes(name))
  ));
  languagesLoaded = true;
  return commonLanguages;
}

// Theme loading with caching
import type { Extension } from '@codemirror/state';
type ThemeExtension = Extension;
const themeCache = new Map<string, ThemeExtension>();
themeCache.set('github-light', githubLight);

async function loadTheme(themeName: string): Promise<ThemeExtension> {
  if (themeCache.has(themeName)) {
    return themeCache.get(themeName)!;
  }

  let theme: ThemeExtension;
  switch (themeName) {
    case 'one-dark':
      theme = (await import('@codemirror/theme-one-dark')).oneDark;
      break;
    case 'github-dark':
      theme = (await import('@uiw/codemirror-theme-github')).githubDark;
      break;
    case 'dracula':
      theme = (await import('@uiw/codemirror-theme-dracula')).dracula;
      break;
    case 'nord':
      theme = (await import('@uiw/codemirror-theme-nord')).nord;
      break;
    case 'vscode-dark':
      theme = (await import('@uiw/codemirror-theme-vscode')).vscodeDark;
      break;
    case 'atomone-dark':
    case 'atomone-light':
      theme = (await import('@uiw/codemirror-theme-atomone')).atomone;
      break;
    case 'xcode-light':
      theme = (await import('@uiw/codemirror-theme-xcode')).xcodeLight;
      break;
    case 'xcode-dark':
      theme = (await import('@uiw/codemirror-theme-xcode')).xcodeDark;
      break;
    default:
      theme = githubLight;
  }

  themeCache.set(themeName, theme);
  return theme;
}

// Light themes list
const lightThemes = ['github-light', 'atomone-light', 'xcode-light'];

const isLightTheme = (themeName: string) => {
  return lightThemes.includes(themeName);
};

// Custom uploader that saves images to ~/.MWriter/images/
const customUploader = async (
  files: FileList,
  schema: Schema,
  _ctx: Ctx,
  _insertPos: number
) => {
  const images: import('@milkdown/prose/model').Node[] = [];

  for (const file of Array.from(files)) {
    if (!file.type.startsWith('image/')) continue;

    try {
      // Read file as base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Save image to ~/.MWriter/images/
      const imagePath = await window.electronAPI.saveImage(base64, file.type);

      // Create image node with local-image:// protocol for local files
      const imageNode = schema.nodes.image.createAndFill({
        src: `local-image://${imagePath}`,
        alt: file.name,
        title: file.name,
      });

      if (imageNode) {
        images.push(imageNode);
      }
    } catch (error) {
      console.error('Failed to upload image:', error);
    }
  }

  return images;
};

interface MilkdownEditorProps {
  initialContent: string;
  theme: ThemeExtension;
  languages: LanguageDescription[];
}

function MilkdownEditor({ initialContent, theme, languages }: MilkdownEditorProps) {
  const editorRef = useRef<Editor | null>(null);
  const isInternalUpdate = useRef(false);
  const setContent = useEditorStore((state) => state.setContent);
  const content = useEditorStore((state) => state.content);
  const lastSyncedContent = useRef<string>(initialContent);

  const { get } = useEditor((root) =>
    Editor.make()
      .config((ctx) => {
        ctx.set(rootCtx, root);
        ctx.set(defaultValueCtx, initialContent);
        ctx.get(listenerCtx).markdownUpdated((_, markdown) => {
          // Mark this as an internal update to prevent sync loop
          isInternalUpdate.current = true;
          lastSyncedContent.current = markdown;
          setContent(markdown);
          // Reset the flag after a microtask
          queueMicrotask(() => {
            isInternalUpdate.current = false;
          });
        });
        // Configure image upload
        ctx.update(uploadConfig.key, (prev) => ({
          ...prev,
          uploader: customUploader,
          enableHtmlFileUploader: true,
        }));
      })
      .use(commonmark)
      .use(gfm)
      .use(history)
      .use(listener)
      .use(trailing)
      .use(upload)
      // Code block with language selector
      .use(codeBlockComponent)
      .config((ctx) => {
        ctx.update(codeBlockConfig.key, (defaultConfig) => ({
          ...defaultConfig,
          languages,
          extensions: [
            basicSetup,
            keymap.of([...defaultKeymap, indentWithTab]),
            indentUnit.of('    '), // 4 spaces for indentation
            theme,
          ],
          expandIcon: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>',
          copyIcon: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
          onCopy: () => {
            // Find the copy button that was just clicked and show feedback
            const activeElement = document.activeElement;
            if (activeElement?.classList.contains('copy-button')) {
              activeElement.classList.add('copied');
              setTimeout(() => {
                activeElement.classList.remove('copied');
              }, 1000);
            }
          },
        }));
      })
      // Custom marks for text styling
      .use(textColorAttr)
      .use(textColorSchema)
      .use(setTextColorCommand)
      .use(backgroundColorAttr)
      .use(backgroundColorSchema)
      .use(setBackgroundColorCommand)
      .use(fontSizeAttr)
      .use(fontSizeSchema)
      .use(setFontSizeCommand)
  );

  // Store editor reference
  useEffect(() => {
    const editor = get();
    if (editor) {
      editorRef.current = editor;
    }
  }, [get]);

  // Sync external content changes (e.g., file open, new file)
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    // Skip if this is an internal update from user typing
    if (isInternalUpdate.current) return;

    // Skip if content matches what we last synced
    if (content === lastSyncedContent.current) return;

    // External content change detected, update editor
    try {
      lastSyncedContent.current = content;
      editor.action(replaceAll(content));
    } catch {
      // Editor might not be ready yet
    }
  }, [content]);

  return (
    <>
      <Milkdown />
      <FloatingToolbar />
      <TableToolbar />
    </>
  );
}

// Hook to load theme and languages
function useEditorResources(themeName: string) {
  const [resources, setResources] = useState<{
    theme: ThemeExtension;
    languages: LanguageDescription[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([loadTheme(themeName), loadLanguages()]).then(([theme, langs]) => {
      if (!cancelled) {
        setResources({ theme, languages: langs });
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [themeName]);

  return { resources, loading };
}

export function WysiwygEditor() {
  const content = useEditorStore((state) => state.content);
  const codeTheme = useSettingsStore((state) => state.codeTheme);
  // Track the content to use when editor remounts (e.g., theme change)
  const contentRef = useRef(content);
  // Update ref when content changes
  useEffect(() => {
    contentRef.current = content;
  }, [content]);
  // Use current content when codeTheme changes (editor remounts)
  const [editorKey, setEditorKey] = useState(codeTheme);
  const [initialContent, setInitialContent] = useState(content);

  // Load theme and languages
  const { resources, loading } = useEditorResources(codeTheme);

  useEffect(() => {
    if (codeTheme !== editorKey) {
      // Theme changed, use current content as initial content for new editor
      setInitialContent(contentRef.current);
      setEditorKey(codeTheme);
    }
  }, [codeTheme, editorKey]);

  // Handle Cmd+click on links
  const handleClick = (e: React.MouseEvent) => {
    // Check if Cmd (Mac) or Ctrl (Windows/Linux) is pressed
    if (e.metaKey || e.ctrlKey) {
      const target = e.target as HTMLElement;
      const link = target.closest('a');
      if (link) {
        e.preventDefault();
        const href = link.getAttribute('href');
        if (href) {
          window.electronAPI.openExternal(href);
        }
      }
    }
  };

  const themeClass = isLightTheme(codeTheme) ? 'code-theme-light' : 'code-theme-dark';

  // Show loading while resources are being loaded
  if (loading || !resources) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[var(--editor-bg)]">
        <div className="text-[var(--editor-text)] opacity-50">Loading editor...</div>
      </div>
    );
  }

  return (
    <div
      className={`h-full w-full overflow-auto bg-[var(--editor-bg)] wysiwyg-editor relative ${themeClass}`}
      onClick={handleClick}
    >
      <MilkdownProvider key={editorKey}>
        <MilkdownEditor
          initialContent={initialContent}
          theme={resources.theme}
          languages={resources.languages}
        />
      </MilkdownProvider>
    </div>
  );
}

export default WysiwygEditor;
