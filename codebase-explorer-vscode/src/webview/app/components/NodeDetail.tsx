import React, { useEffect, useState } from 'react';
import { codeToHtml } from 'shiki';
import { FlowNode } from '../types/report';
import { AskClaude } from './AskClaude';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SourceCard } from './SourceCard';
import { useExplorerStore } from '../store/explorerStore';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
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
        const extension = node.source_location?.file.split('.').pop()?.toLowerCase();
        const lang = extension === 'py'
          ? 'python'
          : extension === 'ts'
            ? 'ts'
            : extension === 'tsx'
              ? 'tsx'
              : extension === 'js'
                ? 'js'
                : extension === 'jsx'
                  ? 'jsx'
                  : 'text';

        const html = await codeToHtml(node.code_snippet, {
          lang,
          theme,
        });

        if (!cancelled) {
          setHighlightedCode(html);
        }
      } catch {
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
    <div className="flex flex-col gap-4 p-5 text-sm" style={{ color: 'var(--vscode-editor-foreground)' }}>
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
        className="rounded-[28px] border p-5"
        style={{
          borderColor: 'var(--vscode-panel-border)',
          background: 'color-mix(in srgb, var(--vscode-editor-background) 90%, var(--vscode-sideBar-background) 10%)',
        }}
      >
        <MarkdownRenderer markdown={node.description} className="markdown-body" />
      </section>

      {node.code_snippet && (
        <section
          className="rounded-[28px] border p-4"
          style={{
            borderColor: 'var(--vscode-panel-border)',
            background: 'color-mix(in srgb, var(--vscode-sideBar-background) 82%, var(--vscode-editor-background) 18%)',
          }}
        >
          <div className="mb-2 text-xs uppercase tracking-[0.2em] opacity-50">Code</div>
          {highlightedCode ? (
            <div
              dangerouslySetInnerHTML={{ __html: highlightedCode }}
            />
          ) : (
            <pre>
              <code>{node.code_snippet}</code>
            </pre>
          )}
        </section>
      )}

      {node.source_location && (
        <SourceCard location={node.source_location} onOpen={handleJumpToSource} />
      )}

      <AskClaude node={node} vscode={vscode} />
    </div>
  );
}
