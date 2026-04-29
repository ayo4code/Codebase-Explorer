import React from 'react';
import { StackSummary } from '../types/report';

export function SummaryCard({ summary }: { summary: StackSummary }) {
  return (
    <div className="p-6 max-w-2xl">
      <h2 className="text-lg font-semibold mb-3" style={{ color: 'var(--vscode-editor-foreground)' }}>
        System Summary
      </h2>
      <p style={{ color: 'var(--vscode-editor-foreground)', opacity: 0.8, lineHeight: 1.6 }}>
        {summary.description}
      </p>
      <div className="mt-4">
        <p className="text-xs uppercase tracking-wide mb-2" style={{ opacity: 0.5, color: 'var(--vscode-editor-foreground)' }}>
          Tech Stack
        </p>
        <div className="flex flex-wrap gap-2">
          {summary.stack.map(s => (
            <span
              key={s}
              className="px-3 py-1 rounded-full text-sm"
              style={{
                border: '1px solid var(--vscode-panel-border)',
                color: 'var(--vscode-editor-foreground)',
              }}
            >
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
