module.exports = {
  content: ['./src/webview/app/**/*.{tsx,ts}'],
  theme: {
    extend: {
      colors: {
        'vscode-bg': 'var(--vscode-editor-background)',
        'vscode-fg': 'var(--vscode-editor-foreground)',
        'vscode-border': 'var(--vscode-panel-border)',
        'vscode-accent': 'var(--vscode-focusBorder)',
        'vscode-surface': 'var(--vscode-sideBar-background)',
      }
    }
  },
  plugins: []
};
