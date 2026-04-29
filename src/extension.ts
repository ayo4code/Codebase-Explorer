import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { parseReport } from './reportParser';
import { ExplorerProvider } from './sidebar/ExplorerProvider';
import { WebviewManager } from './webview/WebviewManager';

function getWorkspaceRoot(): string | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

function loadReport(
  reportPath: string,
  sidebarProvider: ExplorerProvider,
  webviewManager: WebviewManager
): void {
  try {
    const raw = fs.readFileSync(reportPath, 'utf8');
    const report = parseReport(raw);
    sidebarProvider.setReport(report);
    webviewManager.broadcastReport(report);
  } catch (error) {
    vscode.window.showErrorMessage(`Codebase Explorer: Failed to load report - ${String(error)}`);
  }
}

function readReport(reportPath: string): ReturnType<typeof parseReport> | null {
  try {
    if (!fs.existsSync(reportPath)) {
      return null;
    }

    const raw = fs.readFileSync(reportPath, 'utf8');
    return parseReport(raw);
  } catch {
    return null;
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const workspaceRoot = getWorkspaceRoot();
  if (!workspaceRoot) {
    return;
  }

  const reportPath = path.join(workspaceRoot, '.codebase-explorer', 'report.json');
  const sidebarProvider = new ExplorerProvider();
  const webviewManager = new WebviewManager(context.extensionUri);

  const treeProviderRegistration = vscode.window.registerTreeDataProvider(
    'codebaseExplorerSidebar',
    sidebarProvider
  );
  context.subscriptions.push(treeProviderRegistration);

  if (fs.existsSync(reportPath)) {
    loadReport(reportPath, sidebarProvider, webviewManager);
  }

  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, '.codebase-explorer/report.json')
  );
  watcher.onDidCreate(() => {
    loadReport(reportPath, sidebarProvider, webviewManager);
  });
  watcher.onDidChange(() => {
    loadReport(reportPath, sidebarProvider, webviewManager);
  });
  context.subscriptions.push(watcher);

  const openFlowCommand = vscode.commands.registerCommand(
    'codebaseExplorer.openFlow',
    (flowId: string) => {
      const report = readReport(reportPath);
      if (!report) {
        vscode.window.showErrorMessage(
          'Codebase Explorer: No valid .codebase-explorer/report.json found. Run the explore-codebase skill first.'
        );
        return;
      }

      if (flowId === '__overview') {
        webviewManager.openOverview(report);
        return;
      }

      webviewManager.openFlow(report, flowId);
    }
  );
  context.subscriptions.push(openFlowCommand);
}

export function deactivate(): void {}
