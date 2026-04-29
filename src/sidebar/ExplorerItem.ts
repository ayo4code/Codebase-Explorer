import * as vscode from 'vscode';

export type ItemKind = 'section' | 'flow' | 'overview';

export class ExplorerItem extends vscode.TreeItem {
  constructor(
    label: string,
    public readonly kind: ItemKind,
    public readonly flowId: string | undefined,
    collapsibleState: vscode.TreeItemCollapsibleState
  ) {
    super(label, collapsibleState);
    this.contextValue = kind;

    if (kind === 'flow' && flowId) {
      this.command = {
        command: 'codebaseExplorer.openFlow',
        title: 'Open Flow',
        arguments: [flowId],
      };
    }

    if (kind === 'overview') {
      this.command = {
        command: 'codebaseExplorer.openFlow',
        title: 'Open Overview',
        arguments: ['__overview'],
      };
    }
  }
}
