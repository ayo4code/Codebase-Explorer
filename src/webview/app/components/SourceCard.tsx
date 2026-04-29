import React from 'react';
import { SourceLocation } from '../types/report';

interface Props {
  location: SourceLocation;
  title?: string;
  onOpen: () => void;
}

export function SourceCard({ location, title = 'Source Reference', onOpen }: Props) {
  return (
    <button
      onClick={onOpen}
      className="w-full rounded-[24px] border p-4 text-left transition hover:opacity-100"
      style={{
        borderColor: 'var(--vscode-panel-border)',
        background: 'color-mix(in srgb, var(--vscode-sideBar-background) 86%, var(--vscode-editor-background) 14%)',
        color: 'var(--vscode-editor-foreground)',
        opacity: 0.95,
      }}
    >
      <div className="mb-2 text-xs uppercase tracking-[0.2em] opacity-50">{title}</div>
      <div className="font-medium">{location.file}</div>
      <div className="mt-1 text-sm opacity-75">Line {location.line}</div>
    </button>
  );
}
