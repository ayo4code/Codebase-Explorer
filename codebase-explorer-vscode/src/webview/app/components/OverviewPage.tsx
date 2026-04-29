import React from 'react';
import { OverviewSection } from '../types/report';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MermaidDiagram } from './MermaidDiagram';

export function OverviewPage({ overview }: { overview: OverviewSection }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-6">
        <section
          className="rounded-[28px] border p-6 shadow-sm"
          style={{
            borderColor: 'var(--vscode-panel-border)',
            background: 'color-mix(in srgb, var(--vscode-editor-background) 88%, white 12%)',
          }}
        >
          <MarkdownRenderer markdown={overview.summary_markdown} className="markdown-body" />
        </section>

        <section
          className="rounded-[28px] border p-6 shadow-sm"
          style={{
            borderColor: 'var(--vscode-panel-border)',
            background: 'color-mix(in srgb, var(--vscode-editor-background) 90%, var(--vscode-sideBar-background) 10%)',
          }}
        >
          <MarkdownRenderer markdown={overview.architecture_markdown} className="markdown-body" />
        </section>

        <section
          className="rounded-[28px] border p-6 shadow-sm"
          style={{
            borderColor: 'var(--vscode-panel-border)',
            background: 'color-mix(in srgb, var(--vscode-editor-background) 90%, white 10%)',
          }}
        >
          <div className="mb-4">
            <div className="text-xs uppercase tracking-[0.22em] opacity-50">Architecture Map</div>
            <h2 className="mt-2 text-lg font-semibold">Mermaid View</h2>
          </div>
          <MermaidDiagram chart={overview.architecture_mermaid} />
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {overview.modules.map((module) => (
            <article
              key={module.id}
              className="rounded-[28px] border p-5 shadow-sm"
              style={{
                borderColor: 'var(--vscode-panel-border)',
                background: 'color-mix(in srgb, var(--vscode-sideBar-background) 82%, var(--vscode-editor-background) 18%)',
              }}
            >
              <div className="mb-3">
                <div className="text-xs uppercase tracking-[0.22em] opacity-50">Module</div>
                <h3 className="mt-2 text-base font-semibold">{module.label}</h3>
              </div>

              <MarkdownRenderer markdown={module.summary_markdown} className="markdown-body" />

              {module.files.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {module.files.map((file) => (
                    <span
                      key={file}
                      className="rounded-full border px-3 py-1 text-xs"
                      style={{
                        borderColor: 'var(--vscode-panel-border)',
                        background: 'var(--vscode-editor-background)',
                      }}
                    >
                      {file}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
