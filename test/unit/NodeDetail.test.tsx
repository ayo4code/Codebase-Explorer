import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sampleReport from '../fixtures/sample-report.json';
import { NodeDetail } from '../../src/webview/app/components/NodeDetail';
import { ExplorerReport } from '../../src/webview/app/types/report';

jest.mock('shiki/bundle/web', () => ({
  codeToHtml: jest.fn(),
}));

jest.mock('../../src/webview/app/components/AskClaude', () => ({
  AskClaude: () => React.createElement('div', null, 'AskClaude'),
}));

jest.mock('../../src/webview/app/components/MarkdownRenderer', () => ({
  MarkdownRenderer: ({ markdown }: { markdown: string }) => React.createElement('div', null, markdown),
}));

jest.mock('../../src/webview/app/components/SourceCard', () => ({
  SourceCard: () => React.createElement('div', null, 'SourceCard'),
}));

const report = sampleReport as unknown as ExplorerReport;

describe('NodeDetail', () => {
  it('renders a file-style code card header with filename and covered line range', () => {
    const node = report.flows[0].nodes[0];
    const html = renderToStaticMarkup(
      <NodeDetail node={node} vscode={{ postMessage: jest.fn() }} />
    );

    expect(html).toContain('ExplorerItem.ts');
    expect(html).toContain('Lines 15-19');
  });

  it('merges source navigation into the code card instead of rendering a separate source card', () => {
    const node = report.flows[0].nodes[0];
    const html = renderToStaticMarkup(
      <NodeDetail node={node} vscode={{ postMessage: jest.fn() }} />
    );

    expect(html).toContain('Open source');
    expect(html).toContain('codebase-explorer-vscode/src/sidebar/ExplorerItem.ts');
    expect(html).not.toContain('SourceCard');
  });

  it('renders cursor-like code card controls with a copy action', () => {
    const node = report.flows[0].nodes[0];
    const html = renderToStaticMarkup(
      <NodeDetail node={node} vscode={{ postMessage: jest.fn() }} />
    );

    expect(html).toContain('Copy code');
    expect(html).toContain('node-detail-code-meta');
    expect(html).toContain('node-detail-code-actions');
  });
});
