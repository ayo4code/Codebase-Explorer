import * as vscode from 'vscode';

export type ItemKind = 'section' | 'flow' | 'summary' | 'architecture';

export class ExplorerItem extends vscode.TreeItem {
  constructor(
    label: string,
    public readonly kind: ItemKind,
    public readonly flowId: string | undefined,
    collapsibleState: vscode.TreeItemCollapsibleState
  ) {
    super(label, collapsibleState);
    this.contextValue = kind;
  }
}
