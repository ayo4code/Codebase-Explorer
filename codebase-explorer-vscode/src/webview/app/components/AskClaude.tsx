import React, { useState } from 'react';
import { FlowNode } from '../types/report';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
}

export function AskClaude({ node, vscode }: Props) {
  const [question, setQuestion] = useState('');

  const handleAsk = () => {
    if (!question.trim()) return;
    vscode.postMessage({
      type: 'askClaude',
      question,
      nodeLabel: node.label,
      codeSnippet: node.code_snippet,
      sourceFile: node.source_location?.file,
      sourceLine: node.source_location?.line,
    });
    setQuestion('');
  };

  return (
    <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--vscode-panel-border)' }}>
      <p className="text-xs uppercase tracking-wide mb-2" style={{ opacity: 0.5, color: 'var(--vscode-editor-foreground)' }}>
        Ask Claude
      </p>
      <textarea
        value={question}
        onChange={e => setQuestion(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) handleAsk(); }}
        placeholder="Ask a follow-up question about this node..."
        rows={3}
        className="w-full text-sm rounded p-2 resize-none focus:outline-none"
        style={{
          border: '1px solid var(--vscode-panel-border)',
          background: 'var(--vscode-sideBar-background)',
          color: 'var(--vscode-editor-foreground)',
        }}
      />
      <button
        onClick={handleAsk}
        className="mt-2 text-sm px-3 py-1 rounded"
        style={{
          border: '1px solid var(--vscode-focusBorder)',
          color: 'var(--vscode-focusBorder)',
        }}
      >
        Ask in terminal (⌘↵)
      </button>
    </div>
  );
}
