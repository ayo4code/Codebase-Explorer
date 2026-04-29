# Codebase Explorer Report Schema

This document defines the JSON schema that the `explore-codebase` skill writes to `.codebase-explorer/report.json`. The VSCode Extension reads this JSON to render interactive diagrams and flow visualizations.

## Report Structure

The root-level `ExplorerReport` object has four required fields:

```json
{
  "meta": { ... },
  "summary": { ... },
  "architecture": { ... },
  "flows": [ ... ]
}
```

## Meta Object

**Purpose:** Capture report context and generation metadata.

| Field | Type | Description |
|-------|------|-------------|
| `project` | string | The project name (e.g., "chatbi-service") |
| `generated_at` | string | ISO 8601 timestamp of report generation (e.g., "2026-04-29T10:30:00Z") |
| `version` | string | Report format version (currently "1.0") |
| `git_commit` | string | Full or short git commit hash of the analyzed codebase |
| `tier` | enum | Analysis depth: `"quick-scan"`, `"deep-dive"`, or `"full-report"` |
| `user_intent` | string | The user's stated purpose for the analysis (e.g., "understand the SQL generation pipeline") |

**Example:**
```json
{
  "meta": {
    "project": "chatbi-service",
    "generated_at": "2026-04-29T10:30:00Z",
    "version": "1.0",
    "git_commit": "abc123def456",
    "tier": "deep-dive",
    "user_intent": "understand the SQL generation pipeline"
  }
}
```

## Summary Object

**Purpose:** Provide a high-level overview of the project and its tech stack.

| Field | Type | Description |
|-------|------|-------------|
| `description` | string | 2-4 sentence overview of the project. Highlight the primary purpose, key responsibilities, and any surprising architectural choices or performance optimizations. |
| `stack` | string[] | List of major technologies and frameworks (e.g., ["Python", "FastAPI", "LangChain", "PostgreSQL"]). Order by importance. |

**Quality Criteria for `description`:**
- Insight-first: avoid generic boilerplate ("This service manages data")
- Highlight surprising details: if the system uses an unusual caching strategy, mention it
- Connect to user intent: if the user asked about SQL generation, explain why the pipeline is designed as it is
- Specific to this codebase: not a generic description of the framework

## Architecture Object

**Purpose:** Model the system as a directed graph of logical components.

```json
{
  "architecture": {
    "nodes": [ ... ],
    "edges": [ ... ]
  }
}
```

### ArchNode Structure

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier for the node (e.g., "api", "intent", "sql_gen"). Used to reference nodes in edges. |
| `label` | string | Human-readable display name (e.g., "API Layer", "Intent Recognition") |
| `description` | string | 1-2 sentences describing the node's responsibilities and key behaviors |
| `files` | string[] | Array of source file paths that implement this component (e.g., ["src/api/routes.py", "src/api/models.py"]) |
| `annotations` | object | Optional metadata for rendering (currently empty, reserved for future use). |

### Edge Structure

| Field | Type | Description |
|-------|------|-------------|
| `from` | string | Source node id |
| `to` | string | Target node id |
| `label` | string (optional) | Edge label describing the relationship (e.g., "routes question", "executes query") |

## Flows Array

**Purpose:** Model one or more request/data flows through the system, each as a temporal sequence of nodes and edges.

Each flow represents a complete user interaction or system process, e.g., "Natural Language Question to SQL Result".

```json
{
  "flows": [
    {
      "id": "chat-to-sql",
      "title": "Natural Language to SQL Execution",
      "description": "Complete flow from user question to result set",
      "nodes": [ ... ],
      "edges": [ ... ]
    }
  ]
}
```

### Flow Metadata

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique flow identifier (kebab-case, e.g., "chat-to-sql") |
| `title` | string | Human-readable flow name |
| `description` | string | 1-2 sentences explaining the flow's purpose and scope |

### FlowNode Structure

Each node in a flow represents a logical step. Nodes can be steps within a single component or cross multiple components.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique node id within the flow (kebab-case, e.g., "intent-recognition") |
| `label` | string | Display name for the step (e.g., "Intent Recognition") |
| `description` | string | **See quality criteria below** |
| `tech` | string[] | Technologies used in this step (e.g., ["sentence-transformers", "Redis"]). Empty array for external inputs (e.g., user input). |
| `code_snippet` | string or null | 3–8 lines of the most design-revealing code. See guidance below. |
| `source_location` | SourceLocation or null | File and line number where the code snippet is located. Null for external inputs or logical steps without a single source. |
| `git_insight` | string or null | A key git commit or change that shaped this step's implementation. See guidance below. |
| `annotations` | object | Optional metadata (currently empty, reserved for future use). |

### FlowNode `description` Quality Criteria

Write descriptions that reveal the "why" and unexpected implementation details:

1. **Insight-first (2-4 sentences):** Start with what might surprise readers about the implementation.
   - Bad: "The intent classifier processes questions"
   - Good: "The question is converted to a dense vector embedding. A surprising detail: the system uses cosine similarity thresholding (0.85) rather than a classification head, allowing graceful handling of novel intents."

2. **Counter-intuitive details:** Highlight design choices that are non-obvious.
   - Example: "Rather than loading the entire schema upfront, the system introspects only relevant tables based on detected intent, reducing token usage by 40–60%."

3. **Performance or trade-offs:** If the step involves optimization, explain the trade-off.
   - Example: "Dynamic schema fetching trades a few milliseconds of introspection latency for 60% lower LLM token cost."

4. **Context-aware:** Connect to the user's intent from `meta.user_intent`.
   - If the user wanted to understand "SQL generation pipeline," describe why each step matters to SQL correctness.

### `code_snippet` Guidance

**When to include:**
- For processing steps (data transformation, classification, generation, execution)
- For system steps with surprising or non-obvious implementations

**When to use null:**
- External inputs (user input, webhook events, database records)
- Steps with no single canonical code location
- High-level orchestration steps without revealing implementation details

**Selection criteria (3–8 lines):**
- Reveal the "why," not the "what"
- Include the key algorithmic choice or surprising detail
- Use real syntax from the actual codebase (no pseudo-code)
- Avoid setup boilerplate; focus on the core decision point

**Example (good):**
```python
# Reveals: why we cache embeddings and use threshold-based matching
embedding = model.encode(question)
matches = cache.similar_vectors(embedding, threshold=0.85)
if not matches:
    intent = classifier.predict(embedding)
    cache.store(question, embedding, intent)
```

**Example (bad):**
```python
# Too generic, no insight into design
embedding = model.encode(question)
intent = classify(embedding)
```

### `source_location` Guidance

| Field | Type | Description |
|-------|------|-------------|
| `file` | string | Relative path from repo root (e.g., "src/intent/classifier.py") |
| `line` | number | Line number where the key logic begins (start of function or main code block) |

**When to include:**
- When `code_snippet` is non-null
- For any step with identifiable source code

**When to use null:**
- When `code_snippet` is null
- For abstract orchestration steps

### `git_insight` Guidance

**Purpose:** Capture a single, key git commit or change that shaped this step's design.

**Format:**
- Start with commit reference: "Commit abc123def:" or "Commit (date):" or just the commit hash
- Follow with concise insight: what changed, and why it mattered

**When to include:**
- Performance improvements: "Commit 7c3a2f: Reduced embedding computation cost by 60% with semantic cache"
- Bug fixes that shaped design: "Commit 5a8e1b: Added structured output mode, reduced invalid SQL rate from 8% to 1.2%"
- Critical architectural decisions: "Commit 9d4c2e: Implemented query timeout to prevent runaway operations"

**When to use null:**
- Initial implementation or straightforward logic
- Steps without meaningful history
- External dependencies (user input, webhooks)

**How to extract from `git log`:**
1. Run `git log --all --grep="<keyword>"` to find relevant commits
2. Use `git show <commit>` to review the changes
3. Summarize the change in 1 line: what changed and the impact
4. If multiple commits shaped the step, pick the most impactful one

**Example insights:**
- "Commit 7c3a2f: Switched from full schema introspection to lazy loading, cutting schema fetch time by 80%"
- "Commit (2026-01-15): Added fallback chain when LLM generation fails, improving success rate to 99.2%"

## Type Definitions

For reference, the TypeScript interfaces are:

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

## Validation Notes

- All `id` fields must be unique within their scope (node ids unique per flow/architecture)
- All edge `from`/`to` references must point to existing node ids in the same structure
- Timestamps must be valid ISO 8601 format
- `tier` must be one of the three allowed values
- Arrays must not be empty (at least one node in architecture and flows)

## Examples

See `test/fixtures/sample-report.json` for a complete example report for the ChatBI project.
