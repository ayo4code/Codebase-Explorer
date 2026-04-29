import * as vscode from 'vscode';
import { ExplorerItem } from './ExplorerItem';
import { ExplorerReport } from '../webview/app/types/report';

export class ExplorerProvider implements vscode.TreeDataProvider<ExplorerItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<ExplorerItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private report: ExplorerReport | null = null;

  setReport(report: ExplorerReport): void {
    this.report = report;
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: ExplorerItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: ExplorerItem): Promise<ExplorerItem[]> {
    if (!this.report) return [];

    if (!element) {
      const flowSection = new ExplorerItem(
        'Core Flows',
        'section',
        undefined,
        vscode.TreeItemCollapsibleState.Expanded
      );
      flowSection.description = `${this.report.flows.length} flows`;

      return [
        new ExplorerItem('Overview', 'overview', undefined, vscode.TreeItemCollapsibleState.None),
        flowSection,
      ];
    }

    if (element.kind === 'section') {
      return this.report.flows.map((flow) => {
        const item = new ExplorerItem(
          flow.title,
          'flow',
          flow.id,
          vscode.TreeItemCollapsibleState.None
        );
        item.description = `${flow.nodes.length} steps`;
        item.tooltip = `${flow.title}\n${flow.nodes.length} nodes in this flow.`;
        return item;
      });
    }

    return [];
  }
}
