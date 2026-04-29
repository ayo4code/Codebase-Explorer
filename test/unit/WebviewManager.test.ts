import * as vscode from 'vscode';
import sampleReport from '../fixtures/sample-report.json';
import { WebviewManager } from '../../src/webview/WebviewManager';
import { ExplorerReport } from '../../src/webview/app/types/report';

describe('WebviewManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (vscode.workspace as unknown as { workspaceFolders: Array<{ uri: { fsPath: string } }> }).workspaceFolders = [
      { uri: { fsPath: '/workspace/project' } },
    ];
    (vscode.Uri.joinPath as jest.Mock).mockImplementation((...parts: Array<{ fsPath?: string } | string>) => ({
      fsPath: parts.map((part) => (typeof part === 'string' ? part : part.fsPath ?? '')).join('/'),
    }));
  });

  it('creates a panel and pushes report + flow selection into the webview', () => {
    const postMessage = jest.fn();
    const onDidReceiveMessage = jest.fn();
    const onDidDispose = jest.fn();
    const reveal = jest.fn();
    const panel = {
      webview: {
        html: '',
        cspSource: 'vscode-webview://test',
        asWebviewUri: jest.fn((uri) => uri),
        postMessage,
        onDidReceiveMessage,
      },
      onDidDispose,
      reveal,
    };
    (vscode.window.createWebviewPanel as jest.Mock).mockReturnValue(panel);

    const manager = new WebviewManager({ fsPath: '/extension' } as vscode.Uri);

    manager.openFlow(sampleReport as unknown as ExplorerReport, 'sidebar-click-to-detail');

    expect(vscode.window.createWebviewPanel).toHaveBeenCalledWith(
      'codebaseExplorer',
      'Sidebar Click to Node Detail',
      vscode.ViewColumn.One,
      expect.objectContaining({ enableScripts: true })
    );
    expect(panel.webview.html).toContain('<div id="root"></div>');
    expect(postMessage).toHaveBeenNthCalledWith(1, {
      type: 'setReport',
      report: sampleReport,
    });
    expect(postMessage).toHaveBeenNthCalledWith(2, {
      type: 'openFlow',
      flowId: 'sidebar-click-to-detail',
    });
  });

  it('opens files relative to the workspace when the webview emits openFile', async () => {
    const postMessage = jest.fn();
    let messageHandler: ((message: { type: string; file: string; line: number }) => void) | undefined;
    const panel = {
      webview: {
        html: '',
        cspSource: 'vscode-webview://test',
        asWebviewUri: jest.fn((uri) => uri),
        postMessage,
        onDidReceiveMessage: jest.fn((handler) => {
          messageHandler = handler;
        }),
      },
      onDidDispose: jest.fn(),
      reveal: jest.fn(),
    };
    const document = { uri: { fsPath: '/workspace/project/codebase-explorer-vscode/src/sidebar/ExplorerItem.ts' } };
    (vscode.window.createWebviewPanel as jest.Mock).mockReturnValue(panel);
    (vscode.workspace.openTextDocument as jest.Mock).mockResolvedValue(document);
    (vscode.window.showTextDocument as jest.Mock).mockResolvedValue(undefined);

    const manager = new WebviewManager({ fsPath: '/extension' } as vscode.Uri);
    manager.openFlow(sampleReport as unknown as ExplorerReport, 'sidebar-click-to-detail');

    expect(messageHandler).toBeDefined();
    messageHandler!({ type: 'openFile', file: 'codebase-explorer-vscode/src/sidebar/ExplorerItem.ts', line: 15 });
    await Promise.resolve();

    expect(vscode.workspace.openTextDocument).toHaveBeenCalledWith({
      fsPath: '/workspace/project/codebase-explorer-vscode/src/sidebar/ExplorerItem.ts',
    });
    expect(vscode.window.showTextDocument).toHaveBeenCalledWith(
      document,
      expect.objectContaining({
        selection: expect.objectContaining({ startLine: 14, endLine: 14 }),
      })
    );
  });
});
