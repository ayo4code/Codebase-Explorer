import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FlowNode } from '../types/report';
import { AskClaude } from './AskClaude';
import { useExplorerStore } from '../store/explorerStore';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
}

export function NodeDetail({ node, vscode }: Props) {
  const selectNode = useExplorerStore(s => s.selectNode);

  const handleJumpToSource = () => {
    if (!node.source_location) return;
    vscode.postMessage({
      type: 'openFile',
      file: node.source_location.file,
      line: node.source_location.line,
    });
  };

  return (
    <div className="p-4 text-sm" style={{ color: 'var(--vscode-editor-foreground)' }}>
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-base">{node.label}</h3>
        <button
          onClick={() => selectNode(null)}
          className="text-lg leading-none"
          style={{ opacity: 0.4 }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '0.4')}
        >
          ×
        </button>
      </div>

      {node.tech.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {node.tech.map(t => (
            <span
              key={t}
              className="px-2 py-0.5 text-xs rounded-full"
              style={{ border: '1px solid var(--vscode-panel-border)', opacity: 0.8 }}
            >
              {t}
            </span>
          ))}
        </div>
      )}

      <div className="prose prose-sm max-w-none" style={{ opacity: 0.9 }}>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{node.description}</ReactMarkdown>
      </div>

      {node.git_insight && (
        <div
          className="mt-3 p-2 rounded text-xs italic"
          style={{
            borderLeft: '2px solid var(--vscode-focusBorder)',
            background: 'var(--vscode-sideBar-background)',
            opacity: 0.8,
          }}
        >
          {node.git_insight}
        </div>
      )}

      {node.code_snippet && (
        <div className="mt-3">
          <p className="text-xs uppercase tracking-wide mb-1" style={{ opacity: 0.5 }}>Core Code</p>
          <pre
            className="rounded p-3 overflow-x-auto text-xs"
            style={{
              background: 'var(--vscode-sideBar-background)',
              border: '1px solid var(--vscode-panel-border)',
            }}
          >
            <code>{node.code_snippet}</code>
          </pre>
        </div>
      )}

      {node.source_location && (
        <div className="mt-3">
          <button
            onClick={handleJumpToSource}
            className="text-xs underline"
            style={{ opacity: 0.6, color: 'var(--vscode-textLink-foreground)' }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '0.6')}
          >
            📎 {node.source_location.file}:{node.source_location.line}
          </button>
        </div>
      )}

      <AskClaude node={node} vscode={vscode} />
    </div>
  );
}
