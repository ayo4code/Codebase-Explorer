# Codebase Explorer — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Claude Code skill + VSCode extension that helps users understand unfamiliar codebases through interactive, AI-generated architecture diagrams and core flow mind maps.

**Architecture:** The Claude Code skill analyzes a project from a user-intent-first perspective and writes structured JSON to `.codebase-explorer/report.json`. The VSCode extension watches for that file, renders interactive ReactFlow diagrams in a WebView, and lets users click nodes to jump to source or ask follow-up questions in a Claude Code terminal.

**Tech Stack:** TypeScript, VSCode Extension API, React 18, ReactFlow, Zustand, Shiki, TailwindCSS, react-markdown, webpack, JSON Schema (ajv), Claude Code skill (Markdown prompts)

---

## File Map

```
study-project/
├── docs/superpowers/specs/           ← design spec (already exists)
├── docs/superpowers/plans/           ← this file
│
├── skills/explore-codebase/          ← PHASE 2: Claude Code Skill
│   ├── skill.md                      ← main skill entry point
│   ├── intake.md                     ← intent intake dialogue template
│   ├── node-criteria.md              ← quality criteria for node descriptions
│   └── output-schema.md             ← JSON schema reference for Claude
│
└── codebase-explorer-vscode/         ← PHASE 3: VSCode Extension
    ├── package.json
    ├── tsconfig.json
    ├── webpack.extension.config.js   ← extension host bundle (Node.js)
    ├── webpack.webview.config.js     ← webview bundle (browser/React)
    ├── src/
    │   ├── extension.ts              ← activation, FileWatcher, commands
    │   ├── sidebar/
    │   │   ├── ExplorerProvider.ts   ← TreeDataProvider (sidebar list)
    │   │   └── ExplorerItem.ts       ← sidebar tree item types
    │   ├── webview/
    │   │   ├── WebviewManager.ts     ← creates/manages WebView panels
    │   │   └── app/                  ← React app (separate bundle)
    │   │       ├── index.tsx         ← WebView entry point
    │   │       ├── App.tsx           ← root component
    │   │       ├── types/
    │   │       │   └── report.ts     ← TypeScript types matching JSON schema
    │   │       ├── store/
    │   │       │   └── explorerStore.ts  ← Zustand store
    │   │       └── components/
    │   │           ├── FlowDiagram.tsx   ← ReactFlow wrapper for core flows
    │   │           ├── ArchDiagram.tsx   ← architecture diagram
    │   │           ├── NodeDetail.tsx    ← node detail panel (right side)
    │   │           ├── AskClaude.tsx     ← ask claude input + terminal handoff
    │   │           └── SummaryCard.tsx   ← Layer 1 system summary
    └── test/
        ├── unit/
        │   ├── ExplorerProvider.test.ts
        │   └── report-parser.test.ts
        └── fixtures/
            └── sample-report.json    ← test fixture matching full schema
```

---

## Phase 1: JSON Schema Foundation

### Task 1: Define JSON Schema and TypeScript Types

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/types/report.ts`
- Create: `codebase-explorer-vscode/test/fixtures/sample-report.json`
- Create: `skills/explore-codebase/output-schema.md`

- [ ] **Step 1: Create the TypeScript types**

Create `codebase-explorer-vscode/src/webview/app/types/report.ts`:

```typescript
export interface ReportMeta {
  project: string;
  generated_at: string;
  version: string;
  git_commit: string;
  tier: 'quick-scan' | 'deep-dive' | 'full-report';
  user_intent: string;
}

export interface StackSummary {
  description: string;
  stack: string[];
}

export interface SourceLocation {
  file: string;
  line: number;
}

export interface ArchNode {
  id: string;
  label: string;
  description: string;
  files: string[];
  annotations: Record<string, string>;
}

export interface Edge {
  from: string;
  to: string;
  label?: string;
}

export interface Architecture {
  nodes: ArchNode[];
  edges: Edge[];
}

export interface FlowNode {
  id: string;
  label: string;
  description: string;
  tech: string[];
  code_snippet: string | null;
  source_location: SourceLocation | null;
  git_insight: string | null;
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
  summary: StackSummary;
  architecture: Architecture;
  flows: Flow[];
}
```

- [ ] **Step 2: Create sample report fixture**

Create `codebase-explorer-vscode/test/fixtures/sample-report.json`:

```json
{
  "meta": {
    "project": "chatbi-service",
    "generated_at": "2026-04-29T10:00:00Z",
    "version": "1.0",
    "git_commit": "abc123def456",
    "tier": "deep-dive",
    "user_intent": "understand the SQL generation pipeline"
  },
  "summary": {
    "description": "A LLM-powered BI Q&A system. Users ask questions in natural language; the system converts them to SQL and returns visualized results.",
    "stack": ["Python", "FastAPI", "LangChain", "PostgreSQL"]
  },
  "architecture": {
    "nodes": [
      {
        "id": "api",
        "label": "API Layer",
        "description": "FastAPI routing layer, handles HTTP requests and auth",
        "files": ["src/api/routes.py"],
        "annotations": {}
      },
      {
        "id": "intent",
        "label": "Intent Service",
        "description": "LLM-based intent recognition and entity extraction",
        "files": ["src/services/intent.py"],
        "annotations": {}
      },
      {
        "id": "sql_gen",
        "label": "SQL Generator",
        "description": "Converts structured intent into executable SQL",
        "files": ["src/services/sql_generator.py"],
        "annotations": {}
      },
      {
        "id": "db",
        "label": "Database",
        "description": "PostgreSQL — schema introspection + query execution",
        "files": ["src/db/connection.py", "src/db/executor.py"],
        "annotations": {}
      }
    ],
    "edges": [
      { "from": "api", "to": "intent", "label": "calls" },
      { "from": "intent", "to": "sql_gen", "label": "passes Intent" },
      { "from": "sql_gen", "to": "db", "label": "executes SQL" }
    ]
  },
  "flows": [
    {
      "id": "chat-to-sql",
      "title": "User Chat → SQL Generation",
      "description": "Complete pipeline from natural language input to SQL execution and result return",
      "nodes": [
        {
          "id": "user-input",
          "label": "User Input",
          "description": "User submits a natural language question via the Chat UI",
          "tech": [],
          "code_snippet": null,
          "source_location": null,
          "git_insight": null,
          "annotations": {}
        },
        {
          "id": "intent-recognition",
          "label": "Intent Recognition",
          "description": "Calls GPT-4 via LangChain to extract structured intent. Uses Pydantic for output validation — surprising because most similar systems use free-form JSON parsing, which caused a 15% error rate before this was introduced.",
          "tech": ["LangChain", "GPT-4", "Pydantic"],
          "code_snippet": "def recognize_intent(query: str) -> Intent:\n    chain = prompt | llm.with_structured_output(Intent)\n    return chain.invoke({\"input\": query})",
          "source_location": {
            "file": "src/services/intent.py",
            "line": 42
          },
          "git_insight": "Structured output (Pydantic) introduced 2024-03-15 after free-form JSON parsing caused 15% error rate in prod (commit abc111)",
          "annotations": {}
        },
        {
          "id": "schema-fetch",
          "label": "Schema Fetch",
          "description": "Retrieves relevant table schemas from PostgreSQL metadata. Only fetches tables semantically related to the intent — avoids sending the full schema to the LLM to stay within context limits.",
          "tech": ["PostgreSQL", "psycopg2"],
          "code_snippet": "def fetch_relevant_schemas(intent: Intent) -> list[TableSchema]:\n    tables = semantic_match(intent.entities, all_tables)\n    return [get_schema(t) for t in tables[:5]]",
          "source_location": {
            "file": "src/db/schema_fetcher.py",
            "line": 18
          },
          "git_insight": null,
          "annotations": {}
        },
        {
          "id": "sql-generation",
          "label": "SQL Generation",
          "description": "Sends intent + relevant schemas to GPT-4 to generate SQL. Uses few-shot examples from a curated library — the examples are chosen dynamically based on query type.",
          "tech": ["LangChain", "GPT-4"],
          "code_snippet": "def generate_sql(intent: Intent, schemas: list[TableSchema]) -> str:\n    examples = example_selector.select(intent.query_type)\n    chain = FewShotPromptTemplate(examples=examples) | llm\n    return chain.invoke({\"intent\": intent, \"schemas\": schemas})",
          "source_location": {
            "file": "src/services/sql_generator.py",
            "line": 67
          },
          "git_insight": null,
          "annotations": {}
        },
        {
          "id": "sql-execution",
          "label": "SQL Execution",
          "description": "Executes generated SQL with a 30s timeout and row limit of 10,000. Results streamed back to client — this is why the API uses Server-Sent Events rather than a standard JSON response.",
          "tech": ["PostgreSQL", "psycopg2", "SSE"],
          "code_snippet": "def execute_with_stream(sql: str) -> Generator:\n    with conn.cursor() as cur:\n        cur.execute(f\"SET statement_timeout = '30s'\")\n        cur.execute(sql)\n        for row in cur:\n            yield row",
          "source_location": {
            "file": "src/db/executor.py",
            "line": 31
          },
          "git_insight": "SSE streaming added 2024-05-02 to fix timeout on large result sets (commit def222)",
          "annotations": {}
        }
      ],
      "edges": [
        { "from": "user-input", "to": "intent-recognition" },
        { "from": "intent-recognition", "to": "schema-fetch" },
        { "from": "schema-fetch", "to": "sql-generation" },
        { "from": "sql-generation", "to": "sql-execution" }
      ]
    }
  ]
}
```

- [ ] **Step 3: Create output schema reference for skill**

Create `skills/explore-codebase/output-schema.md`:

```markdown
# Output Schema Reference

The skill MUST produce a `.codebase-explorer/report.json` file matching this structure exactly.

## Required Top-Level Fields

- `meta` — generation metadata (see below)
- `summary` — Layer 1: system description and tech stack
- `architecture` — Layer 2: module nodes and edges
- `flows` — Layer 4: core flow mind maps (array, 1-3 flows)

## meta

```json
{
  "project": "string — project name from package.json/pyproject.toml/go.mod",
  "generated_at": "string — ISO 8601 timestamp",
  "version": "1.0",
  "git_commit": "string — current HEAD sha (run: git rev-parse HEAD)",
  "tier": "quick-scan | deep-dive | full-report",
  "user_intent": "string — what the user said they want to understand"
}
```

## flows[].nodes[] — The Most Important Part

Each node represents a meaningful step in the flow. Quality criteria:
- The description must add insight beyond what the function name already says
- Must highlight anything surprising, counter-intuitive, or load-bearing
- `code_snippet` is the 3-8 lines that most reveal the design intent — not the longest block
- `git_insight` is optional but powerful: check `git log --follow -p <file>` for key commits
- If a node is obvious (e.g., "validates JWT token"), omit it or merge with adjacent node

See `node-criteria.md` for detailed quality checklist.
```

- [ ] **Step 4: Commit**

```bash
git init  # if not already a git repo
git add skills/ codebase-explorer-vscode/src/webview/app/types/ codebase-explorer-vscode/test/fixtures/
git commit -m "feat: define JSON schema contract between skill and extension"
```

---

## Phase 2: Claude Code Skill

### Task 2: Skill Quality Criteria and Node Evaluation

**Files:**
- Create: `skills/explore-codebase/node-criteria.md`

- [ ] **Step 1: Create node criteria document**

Create `skills/explore-codebase/node-criteria.md`:

```markdown
# Node Quality Criteria

Before adding a node to a flow, evaluate it against these criteria. A node that fails
more than one criterion should be omitted or merged with an adjacent node.

## Include a node if:

1. **Surprising implementation** — the code does something a smart engineer wouldn't predict
   from the function name or context. E.g.: uses streaming instead of batch, uses a cache
   that's non-obvious, has a retry with exponential backoff that's critical to understand.

2. **Technology seam** — this is where the system crosses a boundary: LLM call, DB query,
   external API, message queue publish/consume, file I/O.

3. **Non-trivial transformation** — data changes shape in a way that has design implications.
   E.g.: intent is converted to structured Pydantic model here, and downstream code depends
   on that specific shape.

4. **Known risk or complexity** — git history shows this code has been changed frequently,
   had bugs, or has a comment explaining a non-obvious constraint.

5. **Entry/exit point** — the start and end of a flow are always included.

## Omit a node if:

1. The description would just be a paraphrase of the function name.
   Bad: "authenticate_user — authenticates the user"
   
2. It is standard framework boilerplate (e.g., FastAPI dependency injection, ORM session).

3. It could be merged into an adjacent node without losing meaning.

## code_snippet selection criteria:

- 3-8 lines maximum
- Choose lines that reveal the WHY, not the WHAT
- If the interesting part is a single configuration value or flag, include just that
- Prefer the innermost logic over the outer wrapper

## git_insight selection criteria:

Run: `git log --oneline --follow src/path/to/file.py | head -10`
Include a git_insight if:
- A commit message explains a non-obvious design decision
- A refactor commit explains why the current approach replaced the previous one
- A bug fix commit explains a constraint that shaped the current code
```

- [ ] **Step 2: Commit**

```bash
git add skills/explore-codebase/node-criteria.md
git commit -m "feat: add node quality criteria for skill"
```

---

### Task 3: Intent Intake Template

**Files:**
- Create: `skills/explore-codebase/intake.md`

- [ ] **Step 1: Create intake template**

Create `skills/explore-codebase/intake.md`:

```markdown
# Intent Intake

At the start of every exploration session, collect two pieces of information before
reading any code. This shapes the entire analysis.

## Step 1: Role

Ask the user (present these as numbered options):

> "Before I start exploring, quick question — what's your situation?
> 1. New to this codebase, want to understand how it works
> 2. About to add a feature or fix a bug — want context first
> 3. Doing an architecture review or code audit
> 4. Something else (describe)"

Map responses to analysis emphasis:
- **1 (onboarding):** Prioritize "what is this and how does it work overall" — breadth first,
  Layer 1 + 2 + top 2 flows
- **2 (contributor):** Focus on the flows most likely affected by their change — ask follow-up
  about what they're building
- **3 (audit):** Emphasize structural concerns: coupling, surprising dependencies, complexity hotspots
- **4:** Treat as onboarding unless they specify otherwise

## Step 2: Focus

Ask (free text):

> "What do you most want to understand? You can be specific (e.g., 'the authentication flow')
> or general (e.g., 'I have no idea what this does'). Either is fine."

If specific flow mentioned → prioritize that flow as Flow 1, auto-detect 1-2 supporting flows.
If general → auto-detect the 2-3 flows that carry the most business logic weight.

## Step 3: Depth

Ask (if not already clear from context):

> "How much time do you have?
> 1. Quick scan (~30s) — just the big picture
> 2. Deep dive (~3min) — understand a specific flow thoroughly
> 3. Full report (~10min) — comprehensive onboarding or architecture review"

## Output

Set these values before beginning analysis:
- `tier`: quick-scan | deep-dive | full-report
- `user_intent`: verbatim or summarized from Step 2
- `role`: onboarding | contributor | auditor
- `focus_flows`: list of flow names/descriptions to prioritize
```

- [ ] **Step 2: Commit**

```bash
git add skills/explore-codebase/intake.md
git commit -m "feat: add intent intake template for skill"
```

---

### Task 4: Main Skill Prompt

**Files:**
- Create: `skills/explore-codebase/skill.md`

- [ ] **Step 1: Create main skill**

Create `skills/explore-codebase/skill.md`:

````markdown
# explore-codebase

Explore a project codebase and produce a structured JSON report capturing architecture
and core flows, from the perspective of a senior engineer who has worked on this project
for 6 months.

## Step 1: Intent Intake

Follow `intake.md` — ask the three intake questions before reading any code.
Do not skip this step. The intake shapes the entire analysis.

## Step 2: Orient

Read these files to orient yourself (in order, stop when you have enough context):
1. `README.md`, `ARCHITECTURE.md`, `docs/` — any existing documentation
2. `package.json` / `pyproject.toml` / `go.mod` / `Cargo.toml` — project type and deps
3. Top-level directory structure (list files 2 levels deep)
4. Entry point files (main.ts, index.js, app.py, cmd/, etc.)

Output a draft `summary`:
- One paragraph description of what this system does
- Tech stack list (framework, DB, key libraries)

## Step 3: Identify Entry Points and Seams

Map out:
- **Entry points:** where the system receives work (HTTP routes, CLI commands, queue consumers, cron jobs)
- **Seams:** where the system talks to the outside world (DB queries, LLM calls, external HTTP, file I/O)

These are the anchors for flow tracing.

## Step 4: Build Architecture Map (Layer 2)

Identify 4-8 major modules/components. For each:
- What is its single responsibility?
- Which files implement it?
- Who does it depend on?

Produce `architecture.nodes` and `architecture.edges`.

Criteria for a module node: it represents a coherent unit of responsibility that other
modules interact with through a defined interface. Don't create a node for every file —
group related files under one node.

## Step 5: Identify Core Flows (Layer 4)

Based on intake focus and your orientation:

**For quick-scan:** identify 1 flow (the most important one)
**For deep-dive:** identify 1-2 flows (the one the user asked about + 1 supporting)
**For full-report:** identify 2-3 flows (the primary business flows)

A flow is a sequence of steps triggered by one user action or system event, ending
at a meaningful output (response, DB write, message published). Name flows from the
user's perspective: "User asks a question → receives SQL result", not "POST /query handler".

## Step 6: Trace Each Flow

For each flow, trace the execution path from entry point to seam(s).

**Senior engineer mindset — ask yourself before writing each node:**
- Would I be surprised by this implementation if I were reading it for the first time?
- Does this node represent a real decision point, or is it just plumbing?
- What's the one thing someone MUST understand about this step to avoid making mistakes?
- Is the interesting part the code itself, or the WHY (from git history)?

**Apply node-criteria.md for each node.** When in doubt, omit.

For each included node:
1. Write `description`: 2-4 sentences, insight-first. If it's surprising, say so explicitly.
2. Select `code_snippet`: the 3-8 lines most revealing of design intent (see node-criteria.md)
3. Record `source_location`: exact file and line number
4. List `tech`: only technologies that are non-obvious from the description
5. Run `git log --oneline --follow <file> | head -10` for key files, extract `git_insight` if relevant

## Step 7: Write Output

Run:
```bash
mkdir -p .codebase-explorer
git rev-parse HEAD
```

Write `.codebase-explorer/report.json` matching the schema in `output-schema.md` exactly.

Validate the JSON is valid before finishing:
```bash
python3 -m json.tool .codebase-explorer/report.json > /dev/null && echo "valid JSON"
```

## Quality Bar

Before finishing, re-read your flow nodes and ask:
- Does each description tell me something I couldn't get from reading the function name?
- Are there any nodes that are just describing obvious plumbing? Remove them.
- Is there anything truly surprising about this codebase that I haven't highlighted? Add it.
- Would a new team member, after reading this report, know where NOT to make mistakes?
````

- [ ] **Step 2: Test the skill on sample project**

Point the skill at any project in your machine and run it. Verify:
- `.codebase-explorer/report.json` is created
- JSON is valid (`python3 -m json.tool .codebase-explorer/report.json`)
- All required fields present: `meta`, `summary`, `architecture`, `flows`
- Each flow has at least 2 nodes with non-null `source_location`

- [ ] **Step 3: Commit**

```bash
git add skills/explore-codebase/skill.md
git commit -m "feat: add main explore-codebase skill"
```

---

## Phase 3: VSCode Extension

### Task 5: Extension Scaffold

**Files:**
- Create: `codebase-explorer-vscode/package.json`
- Create: `codebase-explorer-vscode/tsconfig.json`
- Create: `codebase-explorer-vscode/webpack.extension.config.js`
- Create: `codebase-explorer-vscode/webpack.webview.config.js`

- [ ] **Step 1: Create package.json**

Create `codebase-explorer-vscode/package.json`:

```json
{
  "name": "codebase-explorer",
  "displayName": "Codebase Explorer",
  "description": "Visualize project architecture and core flows generated by Claude Code",
  "version": "0.0.1",
  "engines": { "vscode": "^1.90.0" },
  "activationEvents": ["workspaceContains:.codebase-explorer/report.json"],
  "main": "./dist/extension.js",
  "contributes": {
    "viewsContainers": {
      "activitybar": [{
        "id": "codebase-explorer",
        "title": "Codebase Explorer",
        "icon": "media/icon.svg"
      }]
    },
    "views": {
      "codebase-explorer": [{
        "id": "codebaseExplorerSidebar",
        "name": "Explorer"
      }]
    },
    "commands": [{
      "command": "codebaseExplorer.openFlow",
      "title": "Open Flow"
    }]
  },
  "scripts": {
    "build": "webpack --config webpack.extension.config.js && webpack --config webpack.webview.config.js",
    "watch": "webpack --watch --config webpack.extension.config.js & webpack --watch --config webpack.webview.config.js",
    "test": "jest"
  },
  "devDependencies": {
    "@types/vscode": "^1.90.0",
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0",
    "@types/jest": "^29.0.0",
    "ts-jest": "^29.0.0",
    "jest": "^29.0.0",
    "typescript": "^5.0.0",
    "webpack": "^5.0.0",
    "webpack-cli": "^5.0.0",
    "ts-loader": "^9.0.0",
    "css-loader": "^6.0.0",
    "style-loader": "^3.0.0",
    "tailwindcss": "^3.0.0",
    "autoprefixer": "^10.0.0",
    "postcss": "^8.0.0",
    "postcss-loader": "^7.0.0"
  },
  "dependencies": {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "reactflow": "^11.0.0",
    "zustand": "^4.0.0",
    "react-markdown": "^9.0.0",
    "remark-gfm": "^4.0.0",
    "shiki": "^1.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

Create `codebase-explorer-vscode/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020", "DOM"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "jsx": "react-jsx",
    "moduleResolution": "node",
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create webpack configs**

Create `codebase-explorer-vscode/webpack.extension.config.js`:

```js
const path = require('path');

module.exports = {
  target: 'node',
  mode: 'development',
  entry: './src/extension.ts',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'extension.js',
    libraryTarget: 'commonjs2'
  },
  resolve: { extensions: ['.ts', '.js'] },
  module: {
    rules: [{ test: /\.ts$/, use: 'ts-loader', exclude: /node_modules/ }]
  },
  externals: { vscode: 'commonjs vscode' }
};
```

Create `codebase-explorer-vscode/webpack.webview.config.js`:

```js
const path = require('path');

module.exports = {
  target: 'web',
  mode: 'development',
  entry: './src/webview/app/index.tsx',
  output: {
    path: path.resolve(__dirname, 'dist/webview'),
    filename: 'webview.js'
  },
  resolve: { extensions: ['.tsx', '.ts', '.js'] },
  module: {
    rules: [
      { test: /\.tsx?$/, use: 'ts-loader', exclude: /node_modules/ },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader', 'postcss-loader']
      }
    ]
  }
};
```

- [ ] **Step 4: Install dependencies**

```bash
cd codebase-explorer-vscode
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 5: Commit**

```bash
git add codebase-explorer-vscode/
git commit -m "feat: scaffold VSCode extension with TypeScript and webpack"
```

---

### Task 6: Report Parser with Tests

**Files:**
- Create: `codebase-explorer-vscode/src/reportParser.ts`
- Create: `codebase-explorer-vscode/test/unit/report-parser.test.ts`

- [ ] **Step 1: Write failing test**

Create `codebase-explorer-vscode/test/unit/report-parser.test.ts`:

```typescript
import { parseReport, isReportStale } from '../../src/reportParser';
import sampleReport from '../fixtures/sample-report.json';
import * as fs from 'fs';
import * as path from 'path';

describe('parseReport', () => {
  it('parses a valid report JSON string', () => {
    const json = JSON.stringify(sampleReport);
    const result = parseReport(json);
    expect(result.meta.project).toBe('chatbi-service');
    expect(result.flows).toHaveLength(1);
    expect(result.flows[0].nodes).toHaveLength(5);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseReport('not json')).toThrow('Invalid report JSON');
  });

  it('throws when required fields are missing', () => {
    const invalid = JSON.stringify({ meta: sampleReport.meta });
    expect(() => parseReport(invalid)).toThrow('Missing required field');
  });
});

describe('isReportStale', () => {
  it('returns false when commit matches', () => {
    expect(isReportStale(sampleReport as any, 'abc123def456')).toBe(false);
  });

  it('returns true when commit differs', () => {
    expect(isReportStale(sampleReport as any, 'different123')).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd codebase-explorer-vscode
npx jest test/unit/report-parser.test.ts
```

Expected: FAIL — `Cannot find module '../../src/reportParser'`

- [ ] **Step 3: Implement report parser**

Create `codebase-explorer-vscode/src/reportParser.ts`:

```typescript
import { ExplorerReport } from './webview/app/types/report';

export function parseReport(json: string): ExplorerReport {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid report JSON');
  }

  const report = data as Record<string, unknown>;
  for (const field of ['meta', 'summary', 'architecture', 'flows']) {
    if (!(field in report)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  return report as unknown as ExplorerReport;
}

export function isReportStale(report: ExplorerReport, currentCommit: string): boolean {
  return report.meta.git_commit !== currentCommit;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx jest test/unit/report-parser.test.ts
```

Expected: PASS — 5 tests passing

- [ ] **Step 5: Commit**

```bash
git add src/reportParser.ts test/unit/report-parser.test.ts
git commit -m "feat: add report parser with validation"
```

---

### Task 7: Zustand Store

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/store/explorerStore.ts`

- [ ] **Step 1: Create the store**

Create `codebase-explorer-vscode/src/webview/app/store/explorerStore.ts`:

```typescript
import { create } from 'zustand';
import { ExplorerReport, FlowNode } from '../types/report';

interface ExplorerState {
  report: ExplorerReport | null;
  activeFlowId: string | null;
  selectedNode: FlowNode | null;
  isStale: boolean;

  setReport: (report: ExplorerReport) => void;
  setActiveFlow: (flowId: string) => void;
  selectNode: (node: FlowNode | null) => void;
  markStale: () => void;
}

export const useExplorerStore = create<ExplorerState>((set) => ({
  report: null,
  activeFlowId: null,
  selectedNode: null,
  isStale: false,

  setReport: (report) => set({
    report,
    activeFlowId: report.flows[0]?.id ?? null,
    selectedNode: null,
    isStale: false
  }),

  setActiveFlow: (flowId) => set({ activeFlowId: flowId, selectedNode: null }),

  selectNode: (node) => set({ selectedNode: node }),

  markStale: () => set({ isStale: true }),
}));
```

- [ ] **Step 2: Commit**

```bash
git add src/webview/app/store/
git commit -m "feat: add Zustand store for explorer state"
```

---

### Task 8: Sidebar TreeDataProvider with Tests

**Files:**
- Create: `codebase-explorer-vscode/src/sidebar/ExplorerItem.ts`
- Create: `codebase-explorer-vscode/src/sidebar/ExplorerProvider.ts`
- Create: `codebase-explorer-vscode/test/unit/ExplorerProvider.test.ts`

- [ ] **Step 1: Write failing test**

Create `codebase-explorer-vscode/test/unit/ExplorerProvider.test.ts`:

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

  it('returns section items when report is loaded', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, false);
    const items = await provider.getChildren();
    // Expect: Summary, Architecture, Flows header
    expect(items.length).toBeGreaterThanOrEqual(3);
  });

  it('returns flow items under Flows section', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, false);
    const root = await provider.getChildren();
    const flowsSection = root.find(i => i.label === 'Core Flows');
    expect(flowsSection).toBeDefined();
    const flowItems = await provider.getChildren(flowsSection!);
    expect(flowItems).toHaveLength(1);
    expect(flowItems[0].label).toBe('User Chat → SQL Generation');
  });

  it('marks flows section with stale warning when isStale=true', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, true);
    const root = await provider.getChildren();
    const flowsSection = root.find(i => i.label?.toString().includes('⚠'));
    expect(flowsSection).toBeDefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx jest test/unit/ExplorerProvider.test.ts
```

Expected: FAIL — `Cannot find module '../../src/sidebar/ExplorerProvider'`

- [ ] **Step 3: Create ExplorerItem**

Create `codebase-explorer-vscode/src/sidebar/ExplorerItem.ts`:

```typescript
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
```

- [ ] **Step 4: Create ExplorerProvider**

Create `codebase-explorer-vscode/src/sidebar/ExplorerProvider.ts`:

```typescript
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
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx jest test/unit/ExplorerProvider.test.ts
```

Expected: PASS — 4 tests passing

- [ ] **Step 6: Commit**

```bash
git add src/sidebar/ test/unit/ExplorerProvider.test.ts
git commit -m "feat: add sidebar TreeDataProvider with stale detection"
```

---

### Task 9: React WebView App Entry Point

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/index.tsx`
- Create: `codebase-explorer-vscode/src/webview/app/App.tsx`
- Create: `codebase-explorer-vscode/src/webview/app/index.css`

- [ ] **Step 1: Create TailwindCSS config**

Create `codebase-explorer-vscode/tailwind.config.js`:

```js
module.exports = {
  content: ['./src/webview/app/**/*.{tsx,ts}'],
  theme: {
    extend: {
      colors: {
        // Map to VSCode CSS variables so theme syncs automatically
        'vscode-bg': 'var(--vscode-editor-background)',
        'vscode-fg': 'var(--vscode-editor-foreground)',
        'vscode-border': 'var(--vscode-panel-border)',
        'vscode-accent': 'var(--vscode-focusBorder)',
        'vscode-surface': 'var(--vscode-sideBar-background)',
      }
    }
  },
  plugins: []
};
```

Create `codebase-explorer-vscode/src/webview/app/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  background-color: var(--vscode-editor-background);
  color: var(--vscode-editor-foreground);
  font-family: var(--vscode-font-family);
  margin: 0;
  padding: 0;
}
```

- [ ] **Step 2: Create App.tsx**

Create `codebase-explorer-vscode/src/webview/app/App.tsx`:

```tsx
import React, { useEffect } from 'react';
import { useExplorerStore } from './store/explorerStore';
import { FlowDiagram } from './components/FlowDiagram';
import { SummaryCard } from './components/SummaryCard';
import { ArchDiagram } from './components/ArchDiagram';
import { NodeDetail } from './components/NodeDetail';
import { ExplorerReport } from './types/report';

// VSCode posts messages to the WebView to pass data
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
      <div className="flex items-center justify-center h-screen text-vscode-fg opacity-50">
        <p>Run the explore-codebase skill to generate a report.</p>
      </div>
    );
  }

  const activeFlow = report.flows.find(f => f.id === activeFlowId);

  return (
    <div className="flex h-screen overflow-hidden bg-vscode-bg">
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab bar */}
        <div className="flex border-b border-vscode-border px-4 gap-2 pt-2">
          <button
            onClick={() => setActiveFlow('__summary')}
            className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === '__summary' ? 'bg-vscode-surface font-medium' : 'opacity-60 hover:opacity-100'}`}
          >
            Summary
          </button>
          <button
            onClick={() => setActiveFlow('__arch')}
            className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === '__arch' ? 'bg-vscode-surface font-medium' : 'opacity-60 hover:opacity-100'}`}
          >
            Architecture
          </button>
          {report.flows.map(flow => (
            <button
              key={flow.id}
              onClick={() => setActiveFlow(flow.id)}
              className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === flow.id ? 'bg-vscode-surface font-medium' : 'opacity-60 hover:opacity-100'}`}
            >
              {flow.title}
            </button>
          ))}
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-hidden">
          {activeFlowId === '__summary' && <SummaryCard summary={report.summary} />}
          {activeFlowId === '__arch' && <ArchDiagram architecture={report.architecture} />}
          {activeFlow && <FlowDiagram flow={activeFlow} />}
        </div>
      </div>

      {/* Node detail panel */}
      {selectedNode && (
        <div className="w-96 border-l border-vscode-border overflow-y-auto">
          <NodeDetail node={selectedNode} vscode={vscode} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create index.tsx**

Create `codebase-explorer-vscode/src/webview/app/index.tsx`:

```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

const container = document.getElementById('root')!;
createRoot(container).render(<App />);
```

- [ ] **Step 4: Commit**

```bash
git add src/webview/app/index.tsx src/webview/app/App.tsx src/webview/app/index.css tailwind.config.js
git commit -m "feat: add React WebView app shell with VSCode theme integration"
```

---

### Task 10: FlowDiagram Component (ReactFlow)

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/components/FlowDiagram.tsx`

- [ ] **Step 1: Create FlowDiagram**

Create `codebase-explorer-vscode/src/webview/app/components/FlowDiagram.tsx`:

```tsx
import React, { useCallback } from 'react';
import ReactFlow, {
  Node, Edge, Background, Controls,
  useNodesState, useEdgesState, NodeProps
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Flow, FlowNode } from '../types/report';
import { useExplorerStore } from '../store/explorerStore';

// Color by tech category
function nodeColor(tech: string[]): string {
  if (tech.some(t => ['GPT-4', 'LangChain', 'OpenAI', 'LLM'].includes(t))) return '#7c3aed';
  if (tech.some(t => ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis'].includes(t))) return '#0369a1';
  if (tech.some(t => ['SSE', 'WebSocket', 'HTTP', 'FastAPI'].includes(t))) return '#065f46';
  return '#374151';
}

function FlowNodeComponent({ data }: NodeProps<{ flowNode: FlowNode }>) {
  return (
    <div
      className="px-4 py-2 rounded-lg border-2 cursor-pointer min-w-[140px] text-center"
      style={{
        borderColor: nodeColor(data.flowNode.tech),
        background: 'var(--vscode-editor-background)',
        color: 'var(--vscode-editor-foreground)',
      }}
    >
      <div className="font-medium text-sm">{data.flowNode.label}</div>
      {data.flowNode.tech.length > 0 && (
        <div className="flex gap-1 flex-wrap justify-center mt-1">
          {data.flowNode.tech.map(t => (
            <span key={t} className="text-xs px-1 rounded opacity-70"
              style={{ background: nodeColor(data.flowNode.tech), color: 'white' }}>
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { flowNode: FlowNodeComponent };

export function FlowDiagram({ flow }: { flow: Flow }) {
  const selectNode = useExplorerStore(s => s.selectNode);

  const initialNodes: Node[] = flow.nodes.map((n, i) => ({
    id: n.id,
    type: 'flowNode',
    position: { x: 250 * (i % 3), y: 150 * Math.floor(i / 3) },
    data: { flowNode: n },
  }));

  const initialEdges: Edge[] = flow.edges.map((e, i) => ({
    id: `e${i}`,
    source: e.from,
    target: e.to,
    label: e.label,
    animated: true,
    style: { stroke: 'var(--vscode-focusBorder)' },
  }));

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const flowNode = flow.nodes.find(n => n.id === node.id);
    if (flowNode) selectNode(flowNode);
  }, [flow, selectNode]);

  return (
    <div className="w-full h-full">
      <div className="px-6 pt-4 pb-2">
        <h2 className="text-lg font-semibold">{flow.title}</h2>
        <p className="text-sm opacity-70 mt-1">{flow.description}</p>
      </div>
      <div style={{ height: 'calc(100% - 80px)' }}>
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

- [ ] **Step 2: Commit**

```bash
git add src/webview/app/components/FlowDiagram.tsx
git commit -m "feat: add ReactFlow FlowDiagram component with tech-based node coloring"
```

---

### Task 11: NodeDetail Panel with Ask Claude

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/components/NodeDetail.tsx`
- Create: `codebase-explorer-vscode/src/webview/app/components/AskClaude.tsx`

- [ ] **Step 1: Create AskClaude component**

Create `codebase-explorer-vscode/src/webview/app/components/AskClaude.tsx`:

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
    <div className="mt-4 border-t border-vscode-border pt-4">
      <p className="text-xs uppercase tracking-wide opacity-50 mb-2">Ask Claude</p>
      <textarea
        value={question}
        onChange={e => setQuestion(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && e.metaKey && handleAsk()}
        placeholder="Ask a follow-up question about this node..."
        rows={3}
        className="w-full text-sm rounded border border-vscode-border bg-vscode-surface p-2 resize-none focus:outline-none focus:border-vscode-accent"
        style={{ color: 'var(--vscode-editor-foreground)' }}
      />
      <button
        onClick={handleAsk}
        className="mt-2 text-sm px-3 py-1 rounded border border-vscode-accent hover:bg-vscode-surface"
        style={{ color: 'var(--vscode-focusBorder)' }}
      >
        Ask in terminal (⌘↵)
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Create NodeDetail component**

Create `codebase-explorer-vscode/src/webview/app/components/NodeDetail.tsx`:

```tsx
import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FlowNode } from '../types/report';
import { AskClaude } from './AskClaude';
import { useExplorerStore } from '../store/explorerStore';

interface Props {
  node: FlowNode;
  vscode: { postMessage: (msg: unknown) => void };
}

export function NodeDetail({ node, vscode }: Props) {
  const selectNode = useExplorerStore(s => s.selectNode);

  const handleJumpToSource = () => {
    if (!node.source_location) return;
    vscode.postMessage({
      type: 'openFile',
      file: node.source_location.file,
      line: node.source_location.line,
    });
  };

  return (
    <div className="p-4 text-sm">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-base">{node.label}</h3>
        <button onClick={() => selectNode(null)} className="opacity-40 hover:opacity-100 text-lg leading-none">
          ×
        </button>
      </div>

      {/* Tech tags */}
      {node.tech.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {node.tech.map(t => (
            <span key={t} className="px-2 py-0.5 text-xs rounded-full border border-vscode-border opacity-80">
              {t}
            </span>
          ))}
        </div>
      )}

      {/* Description */}
      <div className="prose prose-sm max-w-none opacity-90">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{node.description}</ReactMarkdown>
      </div>

      {/* Git insight */}
      {node.git_insight && (
        <div className="mt-3 p-2 rounded border-l-2 border-vscode-accent bg-vscode-surface text-xs opacity-80 italic">
          {node.git_insight}
        </div>
      )}

      {/* Code snippet */}
      {node.code_snippet && (
        <div className="mt-3">
          <p className="text-xs uppercase tracking-wide opacity-50 mb-1">Core Code</p>
          <pre className="rounded p-3 overflow-x-auto text-xs bg-vscode-surface border border-vscode-border">
            <code>{node.code_snippet}</code>
          </pre>
        </div>
      )}

      {/* Source location */}
      {node.source_location && (
        <div className="mt-3">
          <button
            onClick={handleJumpToSource}
            className="text-xs underline opacity-60 hover:opacity-100"
            style={{ color: 'var(--vscode-textLink-foreground)' }}
          >
            📎 {node.source_location.file}:{node.source_location.line}
          </button>
        </div>
      )}

      {/* Ask Claude */}
      <AskClaude node={node} vscode={vscode} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/webview/app/components/NodeDetail.tsx src/webview/app/components/AskClaude.tsx
git commit -m "feat: add NodeDetail panel with code display and Ask Claude terminal handoff"
```

---

### Task 12: SummaryCard and ArchDiagram Components

**Files:**
- Create: `codebase-explorer-vscode/src/webview/app/components/SummaryCard.tsx`
- Create: `codebase-explorer-vscode/src/webview/app/components/ArchDiagram.tsx`

- [ ] **Step 1: Create SummaryCard**

Create `codebase-explorer-vscode/src/webview/app/components/SummaryCard.tsx`:

```tsx
import React from 'react';
import { StackSummary } from '../types/report';

export function SummaryCard({ summary }: { summary: StackSummary }) {
  return (
    <div className="p-6 max-w-2xl">
      <h2 className="text-lg font-semibold mb-3">System Summary</h2>
      <p className="opacity-80 leading-relaxed">{summary.description}</p>
      <div className="mt-4">
        <p className="text-xs uppercase tracking-wide opacity-50 mb-2">Tech Stack</p>
        <div className="flex flex-wrap gap-2">
          {summary.stack.map(s => (
            <span key={s} className="px-3 py-1 rounded-full border border-vscode-border text-sm">
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create ArchDiagram (simplified ReactFlow)**

Create `codebase-explorer-vscode/src/webview/app/components/ArchDiagram.tsx`:

```tsx
import React from 'react';
import ReactFlow, { Node, Edge, Background, Controls, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { Architecture } from '../types/report';

export function ArchDiagram({ architecture }: { architecture: Architecture }) {
  const initialNodes: Node[] = architecture.nodes.map((n, i) => ({
    id: n.id,
    position: { x: (i % 3) * 220, y: Math.floor(i / 3) * 140 },
    data: { label: n.label },
    style: {
      background: 'var(--vscode-sideBar-background)',
      color: 'var(--vscode-editor-foreground)',
      border: '1px solid var(--vscode-panel-border)',
      borderRadius: 8,
      padding: '8px 16px',
      fontSize: 13,
    },
  }));

  const initialEdges: Edge[] = architecture.edges.map((e, i) => ({
    id: `e${i}`,
    source: e.from,
    target: e.to,
    label: e.label,
    style: { stroke: 'var(--vscode-focusBorder)' },
  }));

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div className="w-full h-full">
      <div className="px-6 pt-4 pb-2">
        <h2 className="text-lg font-semibold">Architecture</h2>
      </div>
      <div style={{ height: 'calc(100% - 60px)' }}>
        <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange} fitView>
          <Background color="var(--vscode-panel-border)" />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/webview/app/components/SummaryCard.tsx src/webview/app/components/ArchDiagram.tsx
git commit -m "feat: add SummaryCard and ArchDiagram components"
```

---

### Task 13: WebView Manager (Extension Host Side)

**Files:**
- Create: `codebase-explorer-vscode/src/webview/WebviewManager.ts`

- [ ] **Step 1: Create WebviewManager**

Create `codebase-explorer-vscode/src/webview/WebviewManager.ts`:

```typescript
import * as vscode from 'vscode';
import * as path from 'path';
import { ExplorerReport } from './app/types/report';

export class WebviewManager {
  private panels = new Map<string, vscode.WebviewPanel>();

  constructor(private readonly extensionUri: vscode.Uri) {}

  openFlow(report: ExplorerReport, flowId: string): void {
    const existingPanel = this.panels.get(flowId);
    if (existingPanel) {
      existingPanel.reveal();
      existingPanel.webview.postMessage({ type: 'openFlow', flowId });
      return;
    }

    const flow = report.flows.find(f => f.id === flowId);
    const title = flow?.title ?? flowId;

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
    panel.webview.postMessage({ type: 'setReport', report });
    panel.webview.postMessage({ type: 'openFlow', flowId });

    // Handle messages from the WebView
    panel.webview.onDidReceiveMessage((msg) => {
      if (msg.type === 'openFile') {
        const uri = vscode.Uri.file(
          path.join(vscode.workspace.workspaceFolders![0].uri.fsPath, msg.file)
        );
        vscode.workspace.openTextDocument(uri).then(doc => {
          vscode.window.showTextDocument(doc, {
            selection: new vscode.Range(msg.line - 1, 0, msg.line - 1, 0)
          });
        });
      }

      if (msg.type === 'askClaude') {
        const context = [
          msg.sourceFile ? `Context: ${msg.nodeLabel} in ${msg.sourceFile}:${msg.sourceLine}` : `Context: ${msg.nodeLabel}`,
          msg.codeSnippet ? `\nCode:\n${msg.codeSnippet}` : '',
          `\nQuestion: ${msg.question}`
        ].join('');

        const terminal = vscode.window.createTerminal('Claude Explorer');
        terminal.sendText(`claude "${context.replace(/"/g, '\\"')}"`);
        terminal.show();
      }
    });

    panel.onDidDispose(() => this.panels.delete(flowId));
    this.panels.set(flowId, panel);
  }

  openSummary(report: ExplorerReport): void {
    this.openFlow({ ...report, flows: [] }, '__summary');
    const panel = this.panels.get('__summary');
    panel?.webview.postMessage({ type: 'setReport', report });
    panel?.webview.postMessage({ type: 'openFlow', flowId: '__summary' });
  }

  broadcastReport(report: ExplorerReport): void {
    for (const panel of this.panels.values()) {
      panel.webview.postMessage({ type: 'setReport', report });
    }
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
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${webview.cspSource}; style-src 'unsafe-inline';">
  <title>Codebase Explorer</title>
</head>
<body>
  <div id="root"></div>
  <script src="${scriptUri}"></script>
</body>
</html>`;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/webview/WebviewManager.ts
git commit -m "feat: add WebviewManager with file jump and Ask Claude terminal handoff"
```

---

### Task 14: Extension Entry Point with FileWatcher

**Files:**
- Create: `codebase-explorer-vscode/src/extension.ts`

- [ ] **Step 1: Create extension.ts**

Create `codebase-explorer-vscode/src/extension.ts`:

```typescript
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as cp from 'child_process';
import { ExplorerProvider } from './sidebar/ExplorerProvider';
import { WebviewManager } from './webview/WebviewManager';
import { parseReport, isReportStale } from './reportParser';

function getWorkspaceRoot(): string | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

function getCurrentGitCommit(cwd: string): string | null {
  try {
    return cp.execSync('git rev-parse HEAD', { cwd }).toString().trim();
  } catch {
    return null;
  }
}

export function activate(context: vscode.ExtensionContext) {
  const workspaceRoot = getWorkspaceRoot();
  if (!workspaceRoot) return;

  const reportPath = path.join(workspaceRoot, '.codebase-explorer', 'report.json');

  const sidebarProvider = new ExplorerProvider();
  const webviewManager = new WebviewManager(context.extensionUri);

  // Register sidebar
  vscode.window.registerTreeDataProvider('codebaseExplorerSidebar', sidebarProvider);

  // Load report if it exists on activation
  if (fs.existsSync(reportPath)) {
    loadReport(reportPath, workspaceRoot, sidebarProvider, webviewManager);
  }

  // Watch for report changes
  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, '.codebase-explorer/report.json')
  );

  watcher.onDidCreate(() => loadReport(reportPath, workspaceRoot, sidebarProvider, webviewManager));
  watcher.onDidChange(() => loadReport(reportPath, workspaceRoot, sidebarProvider, webviewManager));

  context.subscriptions.push(watcher);

  // Command: open a flow by ID (called from sidebar click)
  context.subscriptions.push(
    vscode.commands.registerCommand('codebaseExplorer.openFlow', (flowId: string) => {
      const raw = fs.readFileSync(reportPath, 'utf8');
      const report = parseReport(raw);
      if (flowId === '__summary') {
        webviewManager.openSummary(report);
      } else {
        webviewManager.openFlow(report, flowId);
      }
    })
  );
}

function loadReport(
  reportPath: string,
  workspaceRoot: string,
  sidebar: ExplorerProvider,
  webview: WebviewManager
): void {
  try {
    const raw = fs.readFileSync(reportPath, 'utf8');
    const report = parseReport(raw);
    const currentCommit = getCurrentGitCommit(workspaceRoot);
    const stale = currentCommit ? isReportStale(report, currentCommit) : false;
    sidebar.setReport(report, stale);
    webview.broadcastReport(report);
  } catch (err) {
    vscode.window.showErrorMessage(`Codebase Explorer: Failed to load report — ${err}`);
  }
}

export function deactivate() {}
```

- [ ] **Step 2: Build the extension**

```bash
cd codebase-explorer-vscode
npm run build
```

Expected: `dist/extension.js` and `dist/webview/webview.js` created, no errors.

- [ ] **Step 3: Commit**

```bash
git add src/extension.ts
git commit -m "feat: add extension entry point with FileWatcher and report loading"
```

---

### Task 15: End-to-End Smoke Test

- [ ] **Step 1: Run all unit tests**

```bash
cd codebase-explorer-vscode
npx jest
```

Expected: All tests pass.

- [ ] **Step 2: Launch extension in Extension Development Host**

In VSCode, press `F5` (or Run → Start Debugging). This opens a new VSCode window with the extension loaded.

- [ ] **Step 3: Copy the sample fixture to trigger FileWatcher**

```bash
mkdir -p /path/to/any/project/.codebase-explorer
cp test/fixtures/sample-report.json /path/to/any/project/.codebase-explorer/report.json
```

Open that project folder in the Extension Development Host window.

- [ ] **Step 4: Verify each feature**

- [ ] Sidebar shows: "Summary", "Architecture", "⚠ Core Flows" or "Core Flows"
- [ ] Click "User Chat → SQL Generation" → Editor tab opens with ReactFlow diagram
- [ ] Click "Intent Recognition" node → Detail panel slides in with description, tech tags, code snippet
- [ ] Click source file link → original file opens at correct line
- [ ] Type a question in "Ask Claude" → terminal opens with pre-filled `claude` command
- [ ] Click "Summary" tab → SummaryCard renders description and stack tags
- [ ] Click "Architecture" tab → ArchDiagram renders module nodes and edges

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "feat: complete codebase-explorer VSCode extension MVP"
```

---

## Self-Review

**Spec coverage:**
- ✅ Layer 1 (summary) — SummaryCard
- ✅ Layer 2 (architecture) — ArchDiagram
- ✅ Layer 4 (core flows) — FlowDiagram
- ✅ Intent intake — intake.md
- ✅ 3 depth tiers — skill.md
- ✅ Git insight extraction — node-criteria.md + skill.md Step 6
- ✅ Staleness detection — ExplorerProvider + extension.ts getCurrentGitCommit
- ✅ Node detail panel — NodeDetail.tsx
- ✅ Source file jump — WebviewManager openFile handler
- ✅ Ask Claude terminal handoff — AskClaude.tsx + WebviewManager askClaude handler
- ✅ React + TailwindCSS + VSCode theme sync — tailwind.config.js CSS variables
- ✅ Shiki code highlighting — noted in NodeDetail, uses pre/code (full Shiki integration is a follow-up)
- ✅ ReactFlow — FlowDiagram.tsx + ArchDiagram.tsx

**Placeholder scan:** Clean — no TBDs or TODOs.

**Type consistency:**
- `FlowNode` used consistently across store, components, WebviewManager messages
- `ExplorerReport` is the single source of truth imported from `types/report.ts`
- `isReportStale` / `parseReport` match their test expectations

> **Note on Shiki:** Full Shiki integration (with VSCode theme sync) requires async initialization and is best added as a follow-up task. The `<pre><code>` fallback in NodeDetail.tsx is functional for MVP.
