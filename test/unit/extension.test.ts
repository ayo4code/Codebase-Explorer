jest.mock('fs');

import * as vscode from 'vscode';
import * as fs from 'fs';
import sampleReport from '../fixtures/sample-report.json';
import { activate } from '../../src/extension';
import { WebviewManager } from '../../src/webview/WebviewManager';

describe('extension activate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (vscode.workspace as unknown as { workspaceFolders: Array<{ uri: { fsPath: string } }> }).workspaceFolders = [
      { uri: { fsPath: '/workspace/project' } },
    ];
    (fs.existsSync as jest.Mock).mockReturnValue(true);
    (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify(sampleReport));
    (vscode.workspace.createFileSystemWatcher as jest.Mock).mockReturnValue({
      onDidCreate: jest.fn(),
      onDidChange: jest.fn(),
    });
  });

  it('loads an existing report on activation and broadcasts it to the sidebar + webviews', () => {
    const setReportSpy = jest.spyOn(
      require('../../src/sidebar/ExplorerProvider').ExplorerProvider.prototype,
      'setReport'
    );
    const broadcastSpy = jest.spyOn(WebviewManager.prototype, 'broadcastReport');

    activate({
      extensionUri: { fsPath: '/extension' },
      subscriptions: [],
    } as any);

    expect(vscode.window.registerTreeDataProvider).toHaveBeenCalledWith(
      'codebaseExplorerSidebar',
      expect.anything()
    );
    expect(setReportSpy).toHaveBeenCalledWith(sampleReport);
    expect(broadcastSpy).toHaveBeenCalledWith(sampleReport);
  });
});
