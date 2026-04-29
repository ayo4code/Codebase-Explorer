import * as vscode from 'vscode';
import { ExplorerItem } from './ExplorerItem';
import { ExplorerReport } from '../webview/app/types/report';

export class ExplorerProvider implements vscode.TreeDataProvider<ExplorerItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<ExplorerItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private report: ExplorerReport | null = null;
  private isStale = false;

  setReport(report: ExplorerReport, isStale: boolean): void {
    this.report = report;
    this.isStale = isStale;
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: ExplorerItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: ExplorerItem): Promise<ExplorerItem[]> {
    if (!this.report) return [];

    if (!element) {
      return [
        new ExplorerItem('Summary', 'summary', undefined, vscode.TreeItemCollapsibleState.None),
        new ExplorerItem('Architecture', 'architecture', undefined, vscode.TreeItemCollapsibleState.None),
        new ExplorerItem(
          this.isStale ? '⚠ Core Flows (may be outdated)' : 'Core Flows',
          'section',
          undefined,
          vscode.TreeItemCollapsibleState.Expanded
        ),
      ];
    }

    if (element.kind === 'section') {
      return this.report.flows.map(
        (flow) => new ExplorerItem(flow.title, 'flow', flow.id, vscode.TreeItemCollapsibleState.None)
      );
    }

    return [];
  }
}
