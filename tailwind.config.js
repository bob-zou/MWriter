/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 自定义主题色
        editor: {
          bg: 'var(--editor-bg)',
          text: 'var(--editor-text)',
          border: 'var(--editor-border)',
          sidebar: 'var(--editor-sidebar)',
          highlight: 'var(--editor-highlight)',
        },
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: 'none',
          },
        },
      },
    },
  },
  plugins: [],
}

