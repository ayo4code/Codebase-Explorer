import React, { useEffect, useState } from 'react';
import { codeToHtml } from 'shiki/bundle/web';
import { FlowNode } from '../types/report';
import { AskClaude } from './AskClaude';
import { MarkdownRenderer } from './MarkdownRenderer';
import { useExplorerStore } from '../store/explorerStore';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
}

function resolveShikiLang(filePath?: string): string {
  const extension = filePath?.split('.').pop()?.toLowerCase();
  if (!extension) return 'text';

  const langMap: Record<string, string> = {
    ts: 'ts',
    tsx: 'tsx',
    js: 'js',
    jsx: 'jsx',
    py: 'python',
    json: 'json',
    md: 'markdown',
    yml: 'yaml',
    yaml: 'yaml',
    sh: 'bash',
    bash: 'bash',
    zsh: 'bash',
    sql: 'sql',
    go: 'go',
    java: 'java',
    rs: 'rust',
    c: 'c',
    h: 'c',
    cpp: 'cpp',
    cc: 'cpp',
    cxx: 'cpp',
    cs: 'csharp',
    php: 'php',
    rb: 'ruby',
    swift: 'swift',
    kt: 'kotlin',
    kts: 'kotlin',
    html: 'html',
    css: 'css',
    scss: 'scss',
    xml: 'xml',
    toml: 'toml',
    ini: 'ini',
    vue: 'vue',
    svelte: 'svelte',
    dockerfile: 'docker',
  };

  return langMap[extension] ?? 'text';
}

function techTagStyle(tech: string): { background: string; border: string; color: string } {
  const label = tech.toLowerCase();

  if (['langchain', 'gpt-4', 'openai', 'claude api', 'claude', 'llm', 'pydantic'].includes(label)) {
    return {
      background: 'rgba(124, 58, 237, 0.12)',
      border: '1px solid rgba(124, 58, 237, 0.35)',
      color: '#a78bfa',
    };
  }

  if (['postgresql', 'mysql', 'mongodb', 'redis', 'psycopg2', 'sqlite'].includes(label)) {
    return {
      background: 'rgba(3, 105, 161, 0.12)',
      border: '1px solid rgba(3, 105, 161, 0.35)',
      color: '#7dd3fc',
    };
  }

  if (['fastapi', 'express', 'http', 'sse', 'websocket', 'asyncio'].includes(label)) {
    return {
      background: 'rgba(6, 95, 70, 0.12)',
      border: '1px solid rgba(6, 95, 70, 0.35)',
      color: '#6ee7b7',
    };
  }

  return {
    background: 'var(--vscode-sideBar-background)',
    border: '1px solid var(--vscode-panel-border)',
    color: 'var(--vscode-editor-foreground)',
  };
}

export function NodeDetail({ node, vscode }: Props) {
  const selectNode = useExplorerStore((state) => state.selectNode);
  const [highlightedCode, setHighlightedCode] = useState<string | null>(null);
  const sourceFile = node.source_location?.file ?? '';
  const sourceFilename = sourceFile ? sourceFile.split('/').pop() ?? sourceFile : 'Snippet';
  const codeLineCount = node.code_snippet?.split('\n').length ?? 0;
  const startLine = node.source_location?.line;
  const endLine = startLine && codeLineCount > 0 ? startLine + codeLineCount - 1 : startLine;
  const lineLabel = startLine
    ? endLine && endLine !== startLine
      ? `Lines ${startLine}-${endLine}`
      : `Line ${startLine}`
    : 'Code snippet';

  useEffect(() => {
    let cancelled = false;

    async function highlightCode(): Promise<void> {
      if (!node.code_snippet) {
        setHighlightedCode(null);
        return;
      }

      try {
        const bodyClasses = document.body.classList;
        const theme = bodyClasses.contains('vscode-light') || bodyClasses.contains('vscode-high-contrast-light')
          ? 'github-light'
          : 'github-dark';
        const lang = resolveShikiLang(node.source_location?.file);

        const html = await codeToHtml(node.code_snippet, {
          lang,
          theme,
        });

        if (!cancelled) {
          setHighlightedCode(html);
        }
      } catch (error) {
        console.warn('Failed to highlight node snippet', error);
        if (!cancelled) {
          setHighlightedCode(null);
        }
      }
    }

    void highlightCode();

    return () => {
      cancelled = true;
    };
  }, [node.code_snippet, node.source_location?.file]);

  const handleJumpToSource = () => {
    if (!node.source_location) return;
    vscode.postMessage({
      type: 'openFile',
      file: node.source_location.file,
      line: node.source_location.line,
    });
  };

  return (
    <div className="flex flex-col gap-3 p-4 text-sm" style={{ color: 'var(--vscode-editor-foreground)' }}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] opacity-45">Selected Step</div>
          <h3 className="mt-1 text-lg font-semibold">{node.label}</h3>
        </div>
        <button
          onClick={() => selectNode(null)}
          className="rounded-full border px-3 py-1 text-xs"
          style={{ borderColor: 'var(--vscode-panel-border)' }}
        >
          Close
        </button>
      </div>

      {node.tech.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {node.tech.map((tech) => (
            <span
              key={tech}
              className="rounded-full px-3 py-1 text-xs"
              style={techTagStyle(tech)}
            >
              {tech}
            </span>
          ))}
        </div>
      )}

      <section
        className="rounded-[24px] border p-4"
        style={{
          borderColor: 'var(--vscode-panel-border)',
          background: 'color-mix(in srgb, var(--vscode-editor-background) 90%, var(--vscode-sideBar-background) 10%)',
        }}
      >
        <MarkdownRenderer markdown={node.description} className="markdown-body" />
      </section>

      {node.code_snippet && (
        <button
          type="button"
          onClick={handleJumpToSource}
          disabled={!node.source_location}
          className="node-detail-code-card overflow-hidden rounded-[24px] border text-left transition"
          style={{
            borderColor: 'var(--vscode-panel-border)',
            background: 'color-mix(in srgb, var(--vscode-sideBar-background) 92%, var(--vscode-editor-background) 8%)',
            cursor: node.source_location ? 'pointer' : 'default',
            opacity: node.source_location ? 1 : 0.96,
          }}
        >
          <div
            className="node-detail-code-header flex items-center gap-2 px-3 py-2"
            style={{
              borderBottom: '1px solid var(--vscode-panel-border)',
              background: 'color-mix(in srgb, var(--vscode-editor-background) 18%, transparent)',
            }}
          >
            <div className="node-detail-code-meta min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="node-detail-code-pill max-w-full truncate rounded-md px-2 py-0.5 text-[11px] font-medium">
                  {sourceFilename}
                </div>
                <div className="shrink-0 text-[11px] opacity-58">{lineLabel}</div>
              </div>
              <div className="mt-1 truncate text-[11px] opacity-50">{sourceFile || lineLabel}</div>
            </div>
          </div>

          <div className="node-detail-code-body px-3 py-2.5">
            {highlightedCode ? (
              <div
                className="node-detail-code-block"
                dangerouslySetInnerHTML={{ __html: highlightedCode }}
              />
            ) : (
              <pre className="node-detail-code-block">
                <code>{node.code_snippet}</code>
              </pre>
            )}
          </div>
        </button>
      )}

      <AskClaude node={node} vscode={vscode} />
    </div>
  );
}
