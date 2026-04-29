# Codebase Explorer Markdown-First Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign Codebase Explorer into a Markdown-first VS Code extension by removing all git-derived behavior, merging Summary and Architecture into a single Overview experience, modernizing node/source presentation, and adding a Marketplace-ready README.

**Architecture:** The redesign keeps the current two-part product boundary: the `explore-codebase` skill still produces `.codebase-explorer/report.json`, and the VS Code extension still consumes that report. The main changes are schema-driven: the report shape shifts from `summary + architecture + git freshness` to `overview + flows`, the extension host becomes report-only with no git logic, and the webview becomes a Markdown reader with one remaining graphical affordance for core flow navigation.

**Tech Stack:** TypeScript, VS Code Extension API, React 18, ReactFlow, Zustand, react-markdown, remark-gfm, TailwindCSS, Shiki, Mermaid, Markdown skill files

---

## File Map

```
study-project/
├── docs/superpowers/specs/2026-04-29-codebase-explorer-markdown-first-redesign.md
├── docs/superpowers/plans/2026-04-29-codebase-explorer-markdown-first-redesign.md
│
├── skills/explore-codebase/
│   ├── skill.md
│   ├── intake.md
│   ├── node-criteria.md
│   └── output-schema.md
│
└── codebase-explorer-vscode/
    ├── README.md                                  ← new Marketplace README
    ├── package.json                               ← add Mermaid dependency if needed
    ├── src/
    │   ├── extension.ts                           ← remove git/stale logic
    │   ├── reportParser.ts                        ← new overview-based parsing
    │   ├── sidebar/
    │   │   ├── ExplorerItem.ts                    ← keep Overview/Flow commands
    │   │   └── ExplorerProvider.ts                ← Overview + Core Flows only
    │   ├── webview/
    │   │   ├── WebviewManager.ts                  ← simpler report-only hydration
    │   │   └── app/
    │   │       ├── App.tsx                        ← new Markdown-first shell
    │   │       ├── index.css                      ← typography and card polish
    │   │       ├── types/report.ts                ← new report interfaces
    │   │       ├── store/explorerStore.ts         ← remove stale state
    │   │       └── components/
    │   │           ├── OverviewPage.tsx           ← new overview reader
    │   │           ├── MarkdownRenderer.tsx       ← shared markdown renderer
    │   │           ├── MermaidDiagram.tsx         ← overview Mermaid rendering
    │   │           ├── SourceCard.tsx             ← Cursor-style source card
    │   │           ├── FlowDiagram.tsx            ← markdown-aware flow shell
    │   │           ├── NodeDetail.tsx             ← modern card stack
    │   │           ├── AskClaude.tsx              ← preserve terminal handoff
    │   │           ├── SummaryCard.tsx            ← delete or retire
    │   │           └── ArchDiagram.tsx            ← delete or retire
    └── test/
        └── unit/
            ├── report-parser.test.ts
            ├── ExplorerProvider.test.ts
            ├── explorerStore.test.ts
            ├── extension.test.ts
            └── WebviewManager.test.ts
```

---

### Task 1: Redefine the Report Schema and Skill Output Contract

**Files:**
- Modify: `skills/explore-codebase/skill.md`
- Modify: `skills/explore-codebase/node-criteria.md`
- Modify: `skills/explore-codebase/output-schema.md`
- Modify: `codebase-explorer-vscode/src/webview/app/types/report.ts`
- Test: `codebase-explorer-vscode/test/fixtures/sample-report.json`

- [ ] **Step 1: Replace the TypeScript report interfaces with the Markdown-first schema**

Update `codebase-explorer-vscode/src/webview/app/types/report.ts`:

```typescript
export interface ReportMeta {
  project: string;
  generated_at: string;
  version: string;
  tier: 'quick-scan' | 'deep-dive' | 'full-report';
  user_intent: string;
}

export interface SourceLocation {
  file: string;
  line: number;
}

export interface OverviewModule {
  id: string;
  label: string;
  summary_markdown: string;
  files: string[];
  annotations: Record<string, string>;
}

export interface OverviewSection {
  summary_markdown: string;
  architecture_markdown: string;
  architecture_mermaid: string;
  modules: OverviewModule[];
}

export interface Edge {
  from: string;
  to: string;
  label?: string;
}

export interface FlowNode {
  id: string;
  label: string;
  description: string;
  tech: string[];
  code_snippet: string | null;
  source_location: SourceLocation | null;
  annotations: Record<string, string>;
}

export interface Flow {
  id: string;
  title: string;
  description: string;
  nodes: FlowNode[];
  edges: Edge[];
}

export interface ExplorerReport {
  meta: ReportMeta;
  overview: OverviewSection;
  flows: Flow[];
}
```

- [ ] **Step 2: Rewrite the sample fixture to match the new schema**

Replace `codebase-explorer-vscode/test/fixtures/sample-report.json` with:

```json
{
  "meta": {
    "project": "study-project",
    "generated_at": "2026-04-29T12:15:03Z",
    "version": "1.0",
    "tier": "full-report",
    "user_intent": "all"
  },
  "overview": {
    "summary_markdown": "## What this is\n\nCodebase Explorer is a two-part system...",
    "architecture_markdown": "## Architecture\n\nThe repository has two major runtimes...",
    "architecture_mermaid": "flowchart TD\n  skill[Explore Skill] --> report[report.json]\n  report --> ext[VS Code Extension]\n  ext --> ui[Webview UI]",
    "modules": [
      {
        "id": "explore-skill",
        "label": "Explore-Codebase Skill",
        "summary_markdown": "Produces the report contract and curates onboarding flows.",
        "files": ["skills/explore-codebase/skill.md"],
        "annotations": {}
      },
      {
        "id": "extension-host",
        "label": "Extension Host Runtime",
        "summary_markdown": "Watches the report file and opens overview or flow panels.",
        "files": ["codebase-explorer-vscode/src/extension.ts"],
        "annotations": {}
      }
    ]
  },
  "flows": [
    {
      "id": "sidebar-click-to-detail",
      "title": "Sidebar Click to Node Detail",
      "description": "## Flow\n\nOpen a flow from the sidebar, render the graph, and inspect a node.",
      "nodes": [
        {
          "id": "open-flow-command",
          "label": "Open Flow Command",
          "description": "The sidebar binds each flow item to `codebaseExplorer.openFlow`.",
          "tech": ["VS Code Extension API"],
          "code_snippet": "this.command = {\n  command: 'codebaseExplorer.openFlow',\n  title: 'Open Flow',\n  arguments: [flowId],\n};",
          "source_location": {
            "file": "codebase-explorer-vscode/src/sidebar/ExplorerItem.ts",
            "line": 15
          },
          "annotations": {}
        }
      ],
      "edges": []
    }
  ]
}
```

- [ ] **Step 3: Update the skill prompt to produce `overview` and remove git language**

Edit `skills/explore-codebase/skill.md` so these output requirements exist in the prompt:

```md
**Produce:** `overview` object with:
- `summary_markdown`
- `architecture_markdown`
- `architecture_mermaid`
- `modules`

Do not collect git history for output.
Do not emit `git_commit` or `git_insight`.
Treat the report as an onboarding snapshot, not a freshness-tracked artifact.
```

Also replace any section that instructs the skill to read `git log` or surface history-driven explanations with:

```md
Focus on design intent visible in the code and structure itself.
If a design rationale is not visible from code, omit it rather than inventing history.
```

- [ ] **Step 4: Update node criteria and output schema docs**

Apply these changes:

In `skills/explore-codebase/node-criteria.md`, delete the entire "Known Risk or Complexity" section that depends on git history and remove any references to `git_insight`.

In `skills/explore-codebase/output-schema.md`, replace the old root shape with:

```md
The root-level `ExplorerReport` object has three required fields:

```json
{
  "meta": { ... },
  "overview": { ... },
  "flows": [ ... ]
}
```
```

And add a new `Overview` section describing:

```md
| `summary_markdown` | string | High-level onboarding summary rendered as Markdown |
| `architecture_markdown` | string | Architecture explanation rendered as Markdown |
| `architecture_mermaid` | string | Mermaid diagram source rendered in the Overview page |
| `modules` | OverviewModule[] | Curated module cards with Markdown summaries |
```

- [ ] **Step 5: Verify the fixture and types align**

Run:

```bash
cd codebase-explorer-vscode
npx jest test/unit/report-parser.test.ts --runInBand
```

Expected: FAIL, because the parser and tests still expect the old schema.

- [ ] **Step 6: Commit**

```bash
git add skills/explore-codebase/skill.md skills/explore-codebase/node-criteria.md skills/explore-codebase/output-schema.md codebase-explorer-vscode/src/webview/app/types/report.ts codebase-explorer-vscode/test/fixtures/sample-report.json
git commit -m "feat: redefine explorer report schema for markdown-first redesign"
```

---

### Task 2: Rewrite the Parser and Remove Git/Stale Logic

**Files:**
- Modify: `codebase-explorer-vscode/src/reportParser.ts`
- Modify: `codebase-explorer-vscode/src/extension.ts`
- Modify: `codebase-explorer-vscode/src/webview/WebviewManager.ts`
- Modify: `codebase-explorer-vscode/src/webview/app/store/explorerStore.ts`
- Test: `codebase-explorer-vscode/test/unit/report-parser.test.ts`
- Test: `codebase-explorer-vscode/test/unit/extension.test.ts`
- Test: `codebase-explorer-vscode/test/unit/WebviewManager.test.ts`
- Test: `codebase-explorer-vscode/test/unit/explorerStore.test.ts`

- [ ] **Step 1: Rewrite the parser tests around `overview` and remove stale checks**

Replace `codebase-explorer-vscode/test/unit/report-parser.test.ts` with:

```typescript
import { parseReport } from '../../src/reportParser';
import sampleReport from '../fixtures/sample-report.json';

describe('parseReport', () => {
  it('parses a valid report JSON string', () => {
    const json = JSON.stringify(sampleReport);
    const result = parseReport(json);
    expect(result.meta.project).toBe('study-project');
    expect(result.overview.modules).toHaveLength(2);
    expect(result.flows).toHaveLength(1);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseReport('not json')).toThrow('Invalid report JSON');
  });

  it('throws when required fields are missing', () => {
    const invalid = JSON.stringify({ meta: sampleReport.meta });
    expect(() => parseReport(invalid)).toThrow('Missing required field');
  });
});
```

- [ ] **Step 2: Run the parser test to verify it fails**

Run:

```bash
cd codebase-explorer-vscode
npx jest test/unit/report-parser.test.ts --runInBand
```

Expected: FAIL because `parseReport` still expects `summary` and `architecture`, and stale-related code/tests still exist.

- [ ] **Step 3: Remove stale-aware parser and store logic**

Update `codebase-explorer-vscode/src/reportParser.ts`:

```typescript
import { ExplorerReport } from './webview/app/types/report';

export function parseReport(json: string): ExplorerReport {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid report JSON');
  }

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Missing required field: meta');
  }

  const report = data as Record<string, unknown>;
  for (const field of ['meta', 'overview', 'flows']) {
    if (!(field in report)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  return report as unknown as ExplorerReport;
}
```

Update `codebase-explorer-vscode/src/webview/app/store/explorerStore.ts`:

```typescript
import { create } from 'zustand';
import { ExplorerReport, FlowNode } from '../types/report';

interface ExplorerState {
  report: ExplorerReport | null;
  activeFlowId: string | null;
  selectedNode: FlowNode | null;

  setReport: (report: ExplorerReport) => void;
  setActiveFlow: (flowId: string) => void;
  selectNode: (node: FlowNode | null) => void;
}

export const useExplorerStore = create<ExplorerState>((set) => ({
  report: null,
  activeFlowId: null,
  selectedNode: null,

  setReport: (report) => set({
    report,
    activeFlowId: '__overview',
    selectedNode: null
  }),

  setActiveFlow: (flowId) => set({ activeFlowId: flowId, selectedNode: null }),

  selectNode: (node) => set({ selectedNode: node }),
}));
```

- [ ] **Step 4: Simplify extension host and webview manager**

Update `codebase-explorer-vscode/src/extension.ts`:

```typescript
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

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('codebaseExplorerSidebar', sidebarProvider)
  );

  if (fs.existsSync(reportPath)) {
    loadReport(reportPath, sidebarProvider, webviewManager);
  }

  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, '.codebase-explorer/report.json')
  );
  watcher.onDidCreate(() => loadReport(reportPath, sidebarProvider, webviewManager));
  watcher.onDidChange(() => loadReport(reportPath, sidebarProvider, webviewManager));
  context.subscriptions.push(watcher);

  context.subscriptions.push(
    vscode.commands.registerCommand('codebaseExplorer.openFlow', (flowId: string) => {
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
    })
  );
}

export function deactivate(): void {}
```

Update `codebase-explorer-vscode/src/webview/WebviewManager.ts`:

```typescript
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
    // existing implementation shape stays, but remove isStale from all postMessage payloads
  }
}
```

- [ ] **Step 5: Update tests to match the new no-git behavior**

Update `codebase-explorer-vscode/test/unit/explorerStore.test.ts` so it no longer references `isStale` or `markStale`, and expects `activeFlowId` to default to `__overview`.

Update `codebase-explorer-vscode/test/unit/extension.test.ts` so it asserts:

```typescript
expect(setReportSpy).toHaveBeenCalledWith(sampleReport);
expect(broadcastSpy).toHaveBeenCalledWith(sampleReport);
```

Update `codebase-explorer-vscode/test/unit/WebviewManager.test.ts` so it expects the first message payload to be:

```typescript
{
  type: 'setReport',
  report: sampleReport
}
```

- [ ] **Step 6: Run focused tests to verify they pass**

Run:

```bash
cd codebase-explorer-vscode
npx jest test/unit/report-parser.test.ts test/unit/explorerStore.test.ts test/unit/extension.test.ts test/unit/WebviewManager.test.ts --runInBand
```

Expected: PASS, with no stale/git assertions remaining.

- [ ] **Step 7: Commit**

```bash
git add codebase-explorer-vscode/src/reportParser.ts codebase-explorer-vscode/src/extension.ts codebase-explorer-vscode/src/webview/WebviewManager.ts codebase-explorer-vscode/src/webview/app/store/explorerStore.ts codebase-explorer-vscode/test/unit/report-parser.test.ts codebase-explorer-vscode/test/unit/explorerStore.test.ts codebase-explorer-vscode/test/unit/extension.test.ts codebase-explorer-vscode/test/unit/WebviewManager.test.ts
git commit -m "refactor: remove git freshness logic from explorer runtime"
```

---

### Task 3: Simplify the Sidebar to Overview + Core Flows

**Files:**
- Modify: `codebase-explorer-vscode/src/sidebar/ExplorerItem.ts`
- Modify: `codebase-explorer-vscode/src/sidebar/ExplorerProvider.ts`
- Test: `codebase-explorer-vscode/test/unit/ExplorerProvider.test.ts`

- [ ] **Step 1: Rewrite the sidebar tests around Overview + Core Flows**

Replace `codebase-explorer-vscode/test/unit/ExplorerProvider.test.ts` with:

```typescript
import { ExplorerProvider } from '../../src/sidebar/ExplorerProvider';
import { ExplorerReport } from '../../src/webview/app/types/report';
import sampleReport from '../fixtures/sample-report.json';

describe('ExplorerProvider', () => {
  let provider: ExplorerProvider;

  beforeEach(() => {
    provider = new ExplorerProvider();
  });

  it('returns empty array when no report loaded', async () => {
    const items = await provider.getChildren();
    expect(items).toHaveLength(0);
  });

  it('returns Overview and Core Flows when report is loaded', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport);
    const items = await provider.getChildren();
    expect(items).toHaveLength(2);
    expect(items[0].label).toBe('Overview');
    expect(items[1].label).toBe('Core Flows');
  });

  it('returns flow items under Core Flows', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport);
    const root = await provider.getChildren();
    const flowsSection = root.find(i => i.label?.toString() === 'Core Flows');
    expect(flowsSection).toBeDefined();
    const flowItems = await provider.getChildren(flowsSection!);
    expect(flowItems).toHaveLength(1);
    expect(flowItems[0].label).toBe('Sidebar Click to Node Detail');
  });
});
```

- [ ] **Step 2: Run the sidebar test to verify it fails**

Run:

```bash
cd codebase-explorer-vscode
npx jest test/unit/ExplorerProvider.test.ts --runInBand
```

Expected: FAIL because the provider still expects Summary/Architecture and stale-aware setReport signature.

- [ ] **Step 3: Update `ExplorerItem` for `__overview`**

Replace `codebase-explorer-vscode/src/sidebar/ExplorerItem.ts` with:

```typescript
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
```

- [ ] **Step 4: Update the provider implementation**

Replace `codebase-explorer-vscode/src/sidebar/ExplorerProvider.ts` with:

```typescript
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
```

- [ ] **Step 5: Run the sidebar test to verify it passes**

Run:

```bash
cd codebase-explorer-vscode
npx jest test/unit/ExplorerProvider.test.ts --runInBand
```

Expected: PASS, with Overview + Core Flows behavior only.

- [ ] **Step 6: Commit**

```bash
git add codebase-explorer-vscode/src/sidebar/ExplorerItem.ts codebase-explorer-vscode/src/sidebar/ExplorerProvider.ts codebase-explorer-vscode/test/unit/ExplorerProvider.test.ts
git commit -m "feat: simplify explorer sidebar to overview and core flows"
```

---

### Task 4: Add Shared Markdown Rendering and Mermaid Support

**Files:**
- Modify: `codebase-explorer-vscode/package.json`
- Create: `codebase-explorer-vscode/src/webview/app/components/MarkdownRenderer.tsx`
- Create: `codebase-explorer-vscode/src/webview/app/components/MermaidDiagram.tsx`
- Modify: `codebase-explorer-vscode/src/webview/app/index.css`

- [ ] **Step 1: Write the failing build precondition**

Add this dependency expectation to `codebase-explorer-vscode/package.json`:

```json
"dependencies": {
  "mermaid": "^11.0.0",
  "react": "^18.0.0",
  "react-dom": "^18.0.0",
  "reactflow": "^11.0.0",
  "zustand": "^4.0.0",
  "react-markdown": "^9.0.0",
  "remark-gfm": "^4.0.0",
  "shiki": "^1.0.0"
}
```

- [ ] **Step 2: Install dependencies**

Run:

```bash
cd codebase-explorer-vscode
npm install
```

Expected: `mermaid` added to `package-lock.json`, install succeeds.

- [ ] **Step 3: Create the shared Markdown renderer**

Create `codebase-explorer-vscode/src/webview/app/components/MarkdownRenderer.tsx`:

```tsx
import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Props {
  markdown: string;
  className?: string;
}

export function MarkdownRenderer({ markdown, className }: Props) {
  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
```

- [ ] **Step 4: Create the Mermaid renderer**

Create `codebase-explorer-vscode/src/webview/app/components/MermaidDiagram.tsx`:

```tsx
import React, { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';

interface Props {
  chart: string;
}

mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'loose',
  theme: 'neutral',
});

export function MermaidDiagram({ chart }: Props) {
  const [svg, setSvg] = useState<string>('');
  const [failed, setFailed] = useState(false);
  const id = useId().replace(/:/g, '-');

  useEffect(() => {
    let cancelled = false;

    async function renderChart(): Promise<void> {
      try {
        const { svg } = await mermaid.render(`mermaid-${id}`, chart);
        if (!cancelled) {
          setSvg(svg);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setSvg('');
          setFailed(true);
        }
      }
    }

    void renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, id]);

  if (failed) {
    return (
      <pre className="overflow-x-auto rounded-xl border p-4 text-xs">
        <code>{chart}</code>
      </pre>
    );
  }

  return (
    <div
      className="overflow-x-auto rounded-2xl border bg-white/40 p-4"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
```

- [ ] **Step 5: Add Markdown/card typography styles**

Append to `codebase-explorer-vscode/src/webview/app/index.css`:

```css
#root {
  height: 100vh;
}

.markdown-body {
  color: var(--vscode-editor-foreground);
  line-height: 1.65;
}

.markdown-body h1,
.markdown-body h2,
.markdown-body h3 {
  line-height: 1.2;
  margin-top: 1.25rem;
  margin-bottom: 0.75rem;
}

.markdown-body pre {
  overflow-x: auto;
  border: 1px solid var(--vscode-panel-border);
  border-radius: 16px;
  padding: 0.9rem 1rem;
  background: var(--vscode-sideBar-background);
}

.markdown-body code {
  font-family: var(--vscode-editor-font-family, monospace);
}
```

- [ ] **Step 6: Run the build to verify the new rendering infrastructure works**

Run:

```bash
cd codebase-explorer-vscode
npm run build
```

Expected: PASS, with Mermaid bundled successfully.

- [ ] **Step 7: Commit**

```bash
git add codebase-explorer-vscode/package.json codebase-explorer-vscode/package-lock.json codebase-explorer-vscode/src/webview/app/components/MarkdownRenderer.tsx codebase-explorer-vscode/src/webview/app/components/MermaidDiagram.tsx codebase-explorer-vscode/src/webview/app/index.css
git commit -m "feat: add markdown and mermaid rendering primitives"
```

---

### Task 5: Build the New Overview Experience

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/components/OverviewPage.tsx`
- Modify: `codebase-explorer-vscode/src/webview/app/App.tsx`

- [ ] **Step 1: Write the failing behavior test target**

Use the existing runtime build as the verification surface for this task; there is no current component test harness. The failure condition is that the app still references `SummaryCard` and `ArchDiagram` as separate tabs after the schema change.

- [ ] **Step 2: Create the Overview page**

Create `codebase-explorer-vscode/src/webview/app/components/OverviewPage.tsx`:

```tsx
import React from 'react';
import { OverviewSection } from '../types/report';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MermaidDiagram } from './MermaidDiagram';

export function OverviewPage({ overview }: { overview: OverviewSection }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-6">
        <section className="rounded-3xl border p-6">
          <MarkdownRenderer markdown={overview.summary_markdown} className="markdown-body" />
        </section>

        <section className="rounded-3xl border p-6">
          <MarkdownRenderer markdown={overview.architecture_markdown} className="markdown-body" />
        </section>

        <section className="rounded-3xl border p-6">
          <h2 className="mb-4 text-lg font-semibold">Architecture Map</h2>
          <MermaidDiagram chart={overview.architecture_mermaid} />
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {overview.modules.map((module) => (
            <article key={module.id} className="rounded-3xl border p-5">
              <h3 className="mb-2 text-base font-semibold">{module.label}</h3>
              <MarkdownRenderer markdown={module.summary_markdown} className="markdown-body" />
              <div className="mt-4 flex flex-wrap gap-2">
                {module.files.map((file) => (
                  <span key={file} className="rounded-full border px-3 py-1 text-xs">
                    {file}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Replace the old Summary/Architecture tabs in App**

Replace `codebase-explorer-vscode/src/webview/app/App.tsx` with:

```tsx
import React, { useEffect } from 'react';
import { useExplorerStore } from './store/explorerStore';
import { FlowDiagram } from './components/FlowDiagram';
import { NodeDetail } from './components/NodeDetail';
import { ExplorerReport } from './types/report';
import { OverviewPage } from './components/OverviewPage';

declare const acquireVsCodeApi: () => { postMessage: (msg: unknown) => void };
const vscode = acquireVsCodeApi();

export function App() {
  const { report, activeFlowId, selectedNode, setReport, setActiveFlow } = useExplorerStore();

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data as { type: string; report?: ExplorerReport; flowId?: string };
      if (msg.type === 'setReport' && msg.report) {
        setReport(msg.report);
      }
      if (msg.type === 'openFlow' && msg.flowId) {
        setActiveFlow(msg.flowId);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [setReport, setActiveFlow]);

  if (!report) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p style={{ color: 'var(--vscode-editor-foreground)', opacity: 0.55 }}>
          Run the explore-codebase skill to generate a report.
        </p>
      </div>
    );
  }

  const activeFlow = report.flows.find((flow) => flow.id === activeFlowId);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--vscode-editor-background)' }}>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex border-b px-4 gap-2 pt-2" style={{ borderColor: 'var(--vscode-panel-border)' }}>
          <button
            onClick={() => setActiveFlow('__overview')}
            className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === '__overview' ? 'font-medium' : 'opacity-60 hover:opacity-100'}`}
            style={activeFlowId === '__overview' ? { background: 'var(--vscode-sideBar-background)' } : {}}
          >
            Overview
          </button>
          {report.flows.map((flow) => (
            <button
              key={flow.id}
              onClick={() => setActiveFlow(flow.id)}
              className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === flow.id ? 'font-medium' : 'opacity-60 hover:opacity-100'}`}
              style={activeFlowId === flow.id ? { background: 'var(--vscode-sideBar-background)' } : {}}
            >
              {flow.title}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {activeFlowId === '__overview' && <OverviewPage overview={report.overview} />}
          {activeFlow && <FlowDiagram flow={activeFlow} />}
        </div>
      </div>

      {selectedNode && (
        <div className="w-[420px] border-l overflow-y-auto" style={{ borderColor: 'var(--vscode-panel-border)' }}>
          <NodeDetail node={selectedNode} vscode={vscode} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run the build to verify the Overview path compiles**

Run:

```bash
cd codebase-explorer-vscode
npm run build
```

Expected: PASS, with no remaining dependency on `SummaryCard` or `ArchDiagram` from `App.tsx`.

- [ ] **Step 5: Commit**

```bash
git add codebase-explorer-vscode/src/webview/app/components/OverviewPage.tsx codebase-explorer-vscode/src/webview/app/App.tsx
git commit -m "feat: add markdown-first overview page"
```

---

### Task 6: Redesign Node Detail and Add Cursor-Style Source Cards

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/components/SourceCard.tsx`
- Modify: `codebase-explorer-vscode/src/webview/app/components/NodeDetail.tsx`
- Modify: `codebase-explorer-vscode/src/webview/app/components/AskClaude.tsx`

- [ ] **Step 1: Create the shared SourceCard component**

Create `codebase-explorer-vscode/src/webview/app/components/SourceCard.tsx`:

```tsx
import React from 'react';
import { SourceLocation } from '../types/report';

interface Props {
  location: SourceLocation;
  title?: string;
  onOpen: () => void;
}

export function SourceCard({ location, title = 'Source Reference', onOpen }: Props) {
  return (
    <button
      onClick={onOpen}
      className="w-full rounded-2xl border p-4 text-left transition hover:opacity-100"
      style={{
        borderColor: 'var(--vscode-panel-border)',
        background: 'var(--vscode-sideBar-background)',
        color: 'var(--vscode-editor-foreground)',
      }}
    >
      <div className="mb-2 text-xs uppercase tracking-wide opacity-50">{title}</div>
      <div className="font-medium">{location.file}</div>
      <div className="mt-1 text-sm opacity-75">Line {location.line}</div>
    </button>
  );
}
```

- [ ] **Step 2: Rewrite NodeDetail as a Markdown/card reader**

Replace `codebase-explorer-vscode/src/webview/app/components/NodeDetail.tsx` with:

```tsx
import React, { useEffect, useState } from 'react';
import { codeToHtml } from 'shiki';
import { FlowNode } from '../types/report';
import { AskClaude } from './AskClaude';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SourceCard } from './SourceCard';
import { useExplorerStore } from '../store/explorerStore';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
}

function techTagStyle(tech: string): { background: string; border: string; color: string } {
  const label = tech.toLowerCase();

  if (['langchain', 'gpt-4', 'openai', 'claude', 'llm', 'pydantic'].includes(label)) {
    return {
      background: 'rgba(124, 58, 237, 0.12)',
      border: '1px solid rgba(124, 58, 237, 0.35)',
      color: '#a78bfa',
    };
  }

  if (['postgresql', 'mysql', 'mongodb', 'redis', 'psycopg2', 'sqlite'].includes(label)) {
    return {
      background: 'rgba(3, 105, 161, 0.12)',
      border: '1px solid rgba(3, 105, 161, 0.35)',
      color: '#7dd3fc',
    };
  }

  return {
    background: 'var(--vscode-sideBar-background)',
    border: '1px solid var(--vscode-panel-border)',
    color: 'var(--vscode-editor-foreground)',
  };
}

export function NodeDetail({ node, vscode }: Props) {
  const selectNode = useExplorerStore((state) => state.selectNode);
  const [highlightedCode, setHighlightedCode] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function highlightCode(): Promise<void> {
      if (!node.code_snippet) {
        setHighlightedCode(null);
        return;
      }

      try {
        const bodyClasses = document.body.classList;
        const theme = bodyClasses.contains('vscode-light') || bodyClasses.contains('vscode-high-contrast-light')
          ? 'github-light'
          : 'github-dark';
        const extension = node.source_location?.file.split('.').pop()?.toLowerCase();
        const lang = extension === 'py' ? 'python' : extension === 'ts' ? 'ts' : extension === 'tsx' ? 'tsx' : extension === 'js' ? 'js' : extension === 'jsx' ? 'jsx' : 'text';
        const html = await codeToHtml(node.code_snippet, { lang, theme });

        if (!cancelled) {
          setHighlightedCode(html);
        }
      } catch {
        if (!cancelled) {
          setHighlightedCode(null);
        }
      }
    }

    void highlightCode();
    return () => {
      cancelled = true;
    };
  }, [node.code_snippet, node.source_location?.file]);

  const handleJumpToSource = () => {
    if (!node.source_location) return;
    vscode.postMessage({
      type: 'openFile',
      file: node.source_location.file,
      line: node.source_location.line,
    });
  };

  return (
    <div className="flex flex-col gap-4 p-5 text-sm" style={{ color: 'var(--vscode-editor-foreground)' }}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide opacity-45">Selected Step</div>
          <h3 className="mt-1 text-lg font-semibold">{node.label}</h3>
        </div>
        <button
          onClick={() => selectNode(null)}
          className="rounded-full border px-3 py-1 text-xs"
          style={{ borderColor: 'var(--vscode-panel-border)' }}
        >
          Close
        </button>
      </div>

      {node.tech.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {node.tech.map((tech) => (
            <span key={tech} className="rounded-full px-3 py-1 text-xs" style={techTagStyle(tech)}>
              {tech}
            </span>
          ))}
        </div>
      )}

      <section className="rounded-3xl border p-5">
        <MarkdownRenderer markdown={node.description} className="markdown-body" />
      </section>

      {node.code_snippet && (
        <section className="rounded-3xl border p-4">
          <div className="mb-2 text-xs uppercase tracking-wide opacity-50">Code</div>
          {highlightedCode ? (
            <div dangerouslySetInnerHTML={{ __html: highlightedCode }} />
          ) : (
            <pre><code>{node.code_snippet}</code></pre>
          )}
        </section>
      )}

      {node.source_location && (
        <SourceCard location={node.source_location} onOpen={handleJumpToSource} />
      )}

      <AskClaude node={node} vscode={vscode} />
    </div>
  );
}
```

- [ ] **Step 3: Make AskClaude visually match the card system**

Replace `codebase-explorer-vscode/src/webview/app/components/AskClaude.tsx` with:

```tsx
import React, { useState } from 'react';
import { FlowNode } from '../types/report';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
}

export function AskClaude({ node, vscode }: Props) {
  const [question, setQuestion] = useState('');

  const handleAsk = () => {
    if (!question.trim()) return;
    vscode.postMessage({
      type: 'askClaude',
      question,
      nodeLabel: node.label,
      codeSnippet: node.code_snippet,
      sourceFile: node.source_location?.file,
      sourceLine: node.source_location?.line,
    });
    setQuestion('');
  };

  return (
    <section className="rounded-3xl border p-4">
      <div className="mb-2 text-xs uppercase tracking-wide opacity-50">Ask Claude</div>
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.metaKey) handleAsk();
        }}
        placeholder="Ask a follow-up question about this step..."
        rows={4}
        className="w-full resize-none rounded-2xl border p-3 text-sm focus:outline-none"
        style={{
          borderColor: 'var(--vscode-panel-border)',
          background: 'var(--vscode-sideBar-background)',
          color: 'var(--vscode-editor-foreground)',
        }}
      />
      <button
        onClick={handleAsk}
        className="mt-3 rounded-full border px-4 py-2 text-sm"
        style={{
          borderColor: 'var(--vscode-focusBorder)',
          color: 'var(--vscode-focusBorder)',
        }}
      >
        Ask in terminal (⌘↵)
      </button>
    </section>
  );
}
```

- [ ] **Step 4: Run the build to verify the redesigned detail panel compiles**

Run:

```bash
cd codebase-explorer-vscode
npm run build
```

Expected: PASS, with NodeDetail rendering Markdown and SourceCard.

- [ ] **Step 5: Commit**

```bash
git add codebase-explorer-vscode/src/webview/app/components/SourceCard.tsx codebase-explorer-vscode/src/webview/app/components/NodeDetail.tsx codebase-explorer-vscode/src/webview/app/components/AskClaude.tsx
git commit -m "feat: redesign node detail as markdown and source cards"
```

---

### Task 7: Modernize Flow Presentation and Retire Old Overview Components

**Files:**
- Modify: `codebase-explorer-vscode/src/webview/app/components/FlowDiagram.tsx`
- Delete: `codebase-explorer-vscode/src/webview/app/components/SummaryCard.tsx`
- Delete: `codebase-explorer-vscode/src/webview/app/components/ArchDiagram.tsx`

- [ ] **Step 1: Update FlowDiagram to present Markdown-aware headers and cleaner layout**

Replace `codebase-explorer-vscode/src/webview/app/components/FlowDiagram.tsx` with:

```tsx
import React, { useCallback } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Edge,
  Node,
  NodeProps,
  useEdgesState,
  useNodesState
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Flow, FlowNode } from '../types/report';
import { useExplorerStore } from '../store/explorerStore';
import { MarkdownRenderer } from './MarkdownRenderer';

function techColor(tech: string[]): string {
  if (tech.some((t) => ['GPT-4', 'LangChain', 'OpenAI', 'LLM', 'Claude'].includes(t))) return '#7c3aed';
  if (tech.some((t) => ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite'].includes(t))) return '#0369a1';
  if (tech.some((t) => ['SSE', 'WebSocket', 'HTTP', 'FastAPI', 'Express'].includes(t))) return '#065f46';
  return '#374151';
}

function FlowNodeComponent({ data }: NodeProps<{ flowNode: FlowNode }>) {
  return (
    <div
      className="min-w-[170px] rounded-2xl border-2 px-4 py-3 text-left shadow-sm"
      style={{
        borderColor: techColor(data.flowNode.tech),
        background: 'var(--vscode-editor-background)',
        color: 'var(--vscode-editor-foreground)',
      }}
    >
      <div className="text-sm font-semibold">{data.flowNode.label}</div>
      {data.flowNode.tech.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {data.flowNode.tech.map((tech) => (
            <span
              key={tech}
              className="rounded-full px-2 py-0.5 text-[11px]"
              style={{ background: techColor(data.flowNode.tech), color: 'white', opacity: 0.88 }}
            >
              {tech}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { flowNode: FlowNodeComponent };

export function FlowDiagram({ flow }: { flow: Flow }) {
  const selectNode = useExplorerStore((state) => state.selectNode);

  const initialNodes: Node[] = flow.nodes.map((node, index) => ({
    id: node.id,
    type: 'flowNode',
    position: { x: 280 * (index % 3), y: 180 * Math.floor(index / 3) },
    data: { flowNode: node }
  }));

  const initialEdges: Edge[] = flow.edges.map((edge, index) => ({
    id: `e${index}`,
    source: edge.from,
    target: edge.to,
    label: edge.label,
    animated: true,
    style: { stroke: 'var(--vscode-focusBorder)' }
  }));

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const flowNode = flow.nodes.find((candidate) => candidate.id === node.id);
    if (flowNode) {
      selectNode(flowNode);
    }
  }, [flow, selectNode]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-5" style={{ borderColor: 'var(--vscode-panel-border)' }}>
        <h2 className="text-xl font-semibold">{flow.title}</h2>
        <MarkdownRenderer markdown={flow.description} className="markdown-body mt-3" />
      </div>
      <div className="min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background color="var(--vscode-panel-border)" />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Remove obsolete components**

Delete:

```bash
rm codebase-explorer-vscode/src/webview/app/components/SummaryCard.tsx
rm codebase-explorer-vscode/src/webview/app/components/ArchDiagram.tsx
```

Expected effect: no remaining imports should reference these files.

- [ ] **Step 3: Run the build to verify old components are fully retired**

Run:

```bash
cd codebase-explorer-vscode
npm run build
```

Expected: PASS, with no missing import errors.

- [ ] **Step 4: Commit**

```bash
git add codebase-explorer-vscode/src/webview/app/components/FlowDiagram.tsx
git rm codebase-explorer-vscode/src/webview/app/components/SummaryCard.tsx codebase-explorer-vscode/src/webview/app/components/ArchDiagram.tsx
git commit -m "refactor: retire legacy summary and architecture views"
```

---

### Task 8: Write the VS Code Marketplace README

**Files:**
- Create: `codebase-explorer-vscode/README.md`

- [ ] **Step 1: Create a Marketplace-ready README**

Create `codebase-explorer-vscode/README.md`:

```md
# Codebase Explorer

Codebase Explorer turns a repository into a guided, visual onboarding experience inside VS Code.

It is designed for developers who need to understand an unfamiliar codebase quickly without reading every file in order. Instead of showing raw dependency graphs, Codebase Explorer renders a structured report with:

- an **Overview** page with architecture notes and a Mermaid diagram
- **Core Flows** that show how important behavior moves through the codebase
- modern **Markdown explanations**, **code blocks**, and **source cards**
- an **Ask Claude** handoff so you can continue investigating a node in your terminal

## How It Works

Codebase Explorer has two parts:

1. An `explore-codebase` Codex skill that analyzes a repository and writes `.codebase-explorer/report.json`
2. A VS Code extension that watches that file and renders the report as a navigable UI

The extension does not analyze the repository itself. It only reads the generated report.

## What the Report Contains

The report is a JSON file with three main sections:

- `meta`: project name, generation time, analysis tier, and user intent
- `overview`: Markdown summary, architecture explanation, Mermaid diagram, and curated module summaries
- `flows`: important code paths, each with steps, code snippets, and source locations

## Generate a Report

Run the `explore-codebase` skill in the target repository and generate:

```text
.codebase-explorer/report.json
```

Once the file exists, Codebase Explorer will pick it up automatically.

## Use the Extension

1. Open the target repository in VS Code
2. Start the extension
3. Open the **Codebase Explorer** activity bar item
4. Click **Overview** for a Markdown-first architecture summary
5. Click a flow under **Core Flows**
6. Click a node to inspect its details, code, and source card
7. Use **Ask Claude** to continue the investigation in your terminal

## Development

```bash
cd codebase-explorer-vscode
npm install
npm run build
```

Then press `F5` in VS Code to open an Extension Development Host.

## Current Scope

Codebase Explorer currently focuses on:

- onboarding-oriented summaries
- Mermaid architecture documentation
- curated flow diagrams
- Markdown-based explanation surfaces
- source navigation and Claude handoff

Out of scope for now:

- annotations written back into the report
- monorepo-specific navigation models
- automatic freshness tracking against git history

## Screenshots

Add screenshots before publishing:

- Overview page
- Core flow diagram
- Node detail with source card
```

- [ ] **Step 2: Verify the README exists and is readable**

Run:

```bash
sed -n '1,240p' codebase-explorer-vscode/README.md
```

Expected: README renders the new Overview/Core Flows product and contains no stale git language.

- [ ] **Step 3: Commit**

```bash
git add codebase-explorer-vscode/README.md
git commit -m "docs: add marketplace readme for codebase explorer"
```

---

### Task 9: Full Verification and Manual Smoke Test

**Files:**
- Verify: `codebase-explorer-vscode/src/**`
- Verify: `.codebase-explorer/report.json`

- [ ] **Step 1: Run the full unit test suite**

Run:

```bash
cd codebase-explorer-vscode
npx jest --runInBand
```

Expected: All unit tests pass under the new schema and no git/stale tests remain.

- [ ] **Step 2: Run a production build**

Run:

```bash
cd codebase-explorer-vscode
npm run build
```

Expected: `dist/extension.js` and `dist/webview/webview.js` are generated with no errors.

- [ ] **Step 3: Launch the extension in Extension Development Host**

In VS Code:

1. Open `codebase-explorer-vscode`
2. Press `F5`
3. Wait for the Extension Development Host window

Expected: the `Codebase Explorer` activity bar icon is visible.

- [ ] **Step 4: Open this repository in the Extension Development Host**

Open `/Users/junquanyao/ai/study-project` in the Extension Development Host.

Expected: the extension sees `.codebase-explorer/report.json` and populates the sidebar.

- [ ] **Step 5: Verify user-facing behavior**

Checklist:

- [ ] Sidebar shows `Overview`
- [ ] Sidebar shows `Core Flows`
- [ ] Clicking `Overview` opens a Markdown-first page
- [ ] Overview renders architecture prose as Markdown
- [ ] Overview renders the Mermaid diagram
- [ ] Overview shows module cards
- [ ] Clicking a flow opens the ReactFlow panel
- [ ] Flow description renders as Markdown
- [ ] Clicking a flow node opens the detail panel
- [ ] Detail panel renders node explanation as Markdown
- [ ] Detail panel renders a code card
- [ ] Detail panel shows a Cursor-style source card
- [ ] Clicking the source card opens the correct file and line
- [ ] Ask Claude opens a terminal with a prefilled command
- [ ] No git/outdated/stale wording appears anywhere in the UI

- [ ] **Step 6: Final commit**

```bash
git add docs/superpowers/specs/2026-04-29-codebase-explorer-markdown-first-redesign.md docs/superpowers/plans/2026-04-29-codebase-explorer-markdown-first-redesign.md skills/explore-codebase codebase-explorer-vscode
git commit -m "feat: ship markdown-first codebase explorer redesign"
```

---

## Self-Review

Spec coverage:

- Git removal: covered in Tasks 1 and 2
- Overview merge: covered in Tasks 3 and 5
- Architecture Mermaid: covered in Tasks 1, 4, and 5
- Markdown-first explanation surfaces: covered in Tasks 4, 5, 6, and 7
- Cursor-style source cards: covered in Task 6
- Marketplace README: covered in Task 8
- Manual smoke verification: covered in Task 9

Placeholder scan:

- No `TBD`/`TODO`
- Each code-changing step includes explicit code or exact edit targets
- Each verification step includes concrete commands and expected outcomes

Type consistency:

- New root report fields are consistently `meta`, `overview`, and `flows`
- `activeFlowId` defaults to `__overview` everywhere after stale removal
- `openFlow` command treats only `__overview` as synthetic panel id
