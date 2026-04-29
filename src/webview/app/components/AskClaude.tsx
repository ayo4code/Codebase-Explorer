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
    <section
      className="rounded-[28px] border p-4"
      style={{
        borderColor: 'var(--vscode-panel-border)',
        background: 'color-mix(in srgb, var(--vscode-sideBar-background) 84%, var(--vscode-editor-background) 16%)',
      }}
    >
      <div className="mb-2 text-xs uppercase tracking-[0.2em] opacity-50">Ask Claude</div>
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.metaKey) handleAsk();
        }}
        placeholder="Ask a follow-up question about this step..."
        rows={4}
        className="w-full resize-none rounded-2xl border p-3 text-sm focus:outline-none"
        style={{
          borderColor: 'var(--vscode-panel-border)',
          background: 'var(--vscode-sideBar-background)',
          color: 'var(--vscode-editor-foreground)',
        }}
      />
      <button
        onClick={handleAsk}
        className="mt-3 rounded-full border px-4 py-2 text-sm"
        style={{
          borderColor: 'var(--vscode-focusBorder)',
          color: 'var(--vscode-focusBorder)',
        }}
      >
        Ask in terminal (⌘↵)
      </button>
    </section>
  );
}
