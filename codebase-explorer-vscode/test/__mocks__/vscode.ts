export const TreeItemCollapsibleState = {
  None: 0,
  Collapsed: 1,
  Expanded: 2
};

export class TreeItem {
  constructor(public label: string, public collapsibleState?: number) {}
}

export class EventEmitter {
  event = jest.fn();
  fire = jest.fn();
}

export const window = {
  registerTreeDataProvider: jest.fn(),
  createWebviewPanel: jest.fn(),
  createTerminal: jest.fn(),
  showErrorMessage: jest.fn(),
  showTextDocument: jest.fn()
};

export const workspace = {
  workspaceFolders: undefined,
  createFileSystemWatcher: jest.fn(),
  openTextDocument: jest.fn()
};

export const commands = {
  registerCommand: jest.fn()
};

export const Uri = {
  file: jest.fn((p: string) => ({ fsPath: p })),
  joinPath: jest.fn()
};

export const ViewColumn = {
  One: 1
};

export class Range {
  constructor(public startLine: number, public startChar: number, public endLine: number, public endChar: number) {}
}

export class RelativePattern {
  constructor(public base: string, public pattern: string) {}
}
