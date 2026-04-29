import * as path from 'path';
import * as vscode from 'vscode';
import { ExplorerReport } from './app/types/report';

type AskClaudeMessage = {
  type: 'askClaude';
  nodeLabel: string;
  question: string;
  sourceFile?: string;
  sourceLine?: number;
  codeSnippet?: string;
};

type OpenFileMessage = {
  type: 'openFile';
  file: string;
  line: number;
};

type WebviewMessage = AskClaudeMessage | OpenFileMessage;

export class WebviewManager {
  private readonly panels = new Map<string, vscode.WebviewPanel>();

  constructor(private readonly extensionUri: vscode.Uri) {}

  openOverview(report: ExplorerReport): void {
    this.openPanel(report, '__overview', 'Overview');
  }

  openFlow(report: ExplorerReport, flowId: string): void {
    this.openPanel(report, flowId, report.flows.find((flow) => flow.id === flowId)?.title ?? flowId);
  }

  broadcastReport(report: ExplorerReport): void {
    for (const panel of this.panels.values()) {
      panel.webview.postMessage({ type: 'setReport', report });
    }
  }

  private openPanel(report: ExplorerReport, panelId: string, title: string): void {
    const existingPanel = this.panels.get(panelId);
    if (existingPanel) {
      existingPanel.reveal();
      existingPanel.webview.postMessage({ type: 'setReport', report });
      existingPanel.webview.postMessage({ type: 'openFlow', flowId: panelId });
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      'codebaseExplorer',
      title,
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview')],
      }
    );

    panel.webview.html = this.getHtml(panel.webview);
    panel.webview.onDidReceiveMessage((message: WebviewMessage) => {
      void this.handleMessage(message);
    });
    panel.onDidDispose(() => {
      this.panels.delete(panelId);
    });

    this.panels.set(panelId, panel);
    panel.webview.postMessage({ type: 'setReport', report });
    panel.webview.postMessage({ type: 'openFlow', flowId: panelId });
  }

  private async handleMessage(message: WebviewMessage): Promise<void> {
    if (message.type === 'openFile') {
      await this.openFile(message.file, message.line);
      return;
    }

    if (message.type === 'askClaude') {
      this.askClaude(message);
    }
  }

  private async openFile(file: string, line: number): Promise<void> {
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!workspaceRoot) {
      return;
    }

    const uri = vscode.Uri.file(path.join(workspaceRoot, file));
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document, {
      selection: new vscode.Range(line - 1, 0, line - 1, 0),
    });
  }

  private askClaude(message: AskClaudeMessage): void {
    const location = message.sourceFile && message.sourceLine
      ? `Context: ${message.nodeLabel} in ${message.sourceFile}:${message.sourceLine}`
      : `Context: ${message.nodeLabel}`;
    const code = message.codeSnippet ? `\nCode:\n${message.codeSnippet}` : '';
    const prompt = `${location}${code}\nQuestion: ${message.question}`.replace(/"/g, '\\"');

    const terminal = vscode.window.createTerminal('Claude Explorer');
    terminal.sendText(`claude "${prompt}"`);
    terminal.show();
  }

  private getHtml(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', 'webview.js')
    );

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${webview.cspSource} 'wasm-unsafe-eval'; style-src ${webview.cspSource} 'unsafe-inline';">
  <title>Codebase Explorer</title>
</head>
<body>
  <div id="root"></div>
  <script src="${scriptUri}"></script>
</body>
</html>`;
  }
}
