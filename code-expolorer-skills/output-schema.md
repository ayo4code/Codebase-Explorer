# Codebase Explorer Report Schema

This document defines the JSON schema that the `explore-codebase` skill writes to `.codebase-explorer/report.json`. The VS Code extension reads this JSON to render onboarding summaries and flow visualizations.

The skill is not complete until this file has been written to disk in the target repository.

## Report Structure

The root-level `ExplorerReport` object has three required fields:

```json
{
  "meta": { ... },
  "overview": { ... },
  "flows": [ ... ]
}
```

## Meta Object

**Purpose:** Capture report context for an onboarding snapshot.

| Field | Type | Description |
|-------|------|-------------|
| `project` | string | The project name (e.g., "study-project") |
| `generated_at` | string | ISO 8601 timestamp of report generation |
| `version` | string | Report format version (currently "1.0") |
| `tier` | enum | Inferred analysis depth: `"quick-scan"`, `"deep-dive"`, or `"full-report"` |
| `user_intent` | string | Skill-inferred objective for the report, such as `"autonomous codebase onboarding"` or `"extension runtime and UI architecture"` |

## Overview

**Purpose:** Present the onboarding summary, architecture explanation, and curated module cards.

| Field | Type | Description |
|-------|------|-------------|
| `summary_markdown` | string | High-level onboarding summary rendered as Markdown |
| `architecture_markdown` | string | Architecture explanation rendered as Markdown |
| `architecture_mermaid` | string | Mermaid diagram source rendered in the Overview page |
| `modules` | OverviewModule[] | Curated module cards with Markdown summaries |

### OverviewModule Structure

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier for the module |
| `label` | string | Human-readable display name |
| `summary_markdown` | string | Markdown summary describing the module's role |
| `files` | string[] | Source files that anchor the module |
| `annotations` | object | Optional metadata for rendering; use `{}` for now |

## Flows Array

**Purpose:** Model one or more request or data flows through the system.

### Flow Structure

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique flow identifier |
| `title` | string | Human-readable flow name |
| `description` | string | Markdown-capable explanation of the flow's purpose and scope |
| `nodes` | FlowNode[] | Ordered set of flow nodes |
| `edges` | Edge[] | Directed relationships between nodes |

### FlowNode Structure

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique node id within the flow |
| `label` | string | Display name for the step |
| `description` | string | Insight-first explanation of what matters in this step |
| `tech` | string[] | Technologies used in this step |
| `code_snippet` | string or null | 3-8 lines of design-revealing code, or `null` |
| `source_location` | SourceLocation or null | File and line number for the snippet, or `null` |
| `annotations` | object | Optional metadata for rendering; use `{}` for now |

### SourceLocation Structure

| Field | Type | Description |
|-------|------|-------------|
| `file` | string | Relative path from repo root |
| `line` | number | Line number where the relevant logic begins |

### Edge Structure

| Field | Type | Description |
|-------|------|-------------|
| `from` | string | Source node id |
| `to` | string | Target node id |
| `label` | string (optional) | Relationship label |

## Type Definitions

For reference, the TypeScript interfaces are:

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

## Validation Notes

- All `id` fields must be unique within their scope
- All edge `from` and `to` references must point to existing node ids in the same flow
- Timestamps must be valid ISO 8601 format
- `tier` must be one of the three allowed values
- `user_intent` should be a short inferred summary of the repository reading objective, not a user-quoted sentence
- `overview.modules` and `flows` must not be empty

## Examples

See `codebase-explorer-vscode/test/fixtures/sample-report.json` for a complete example report.
