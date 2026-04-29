# Codebase Explorer — Design Spec

**Date:** 2026-04-29  
**Status:** Approved

---

## Overview

A two-component system for exploring project codebases with the perspective of a senior engineer who has worked on the project for 6 months. The system consists of:

1. **Claude Code Skill** — analyzes the codebase, outputs structured JSON
2. **VSCode Extension** — watches for JSON output, renders interactive diagrams

The two components are fully decoupled. JSON files in `.codebase-explorer/` are the only contract between them.

---

## Target Users

- New team members onboarding to an unfamiliar codebase
- Engineers adding features and needing to understand existing flows
- Architects doing code reviews
- Open source contributors exploring a project for the first time

---

## Core Principle

This tool produces **insight**, not information. The goal is to simulate what a senior engineer would tell a new team member in their first week — focused on the 20% of code that explains 80% of behavior, highlighting surprising or counter-intuitive design decisions, and always answering "why" not just "what".

---

## Architecture

```
User runs Claude Code skill in terminal
    → skill performs intent intake (who are you, what do you want to understand?)
    → skill analyzes codebase with senior engineer perspective
    → skill writes .codebase-explorer/report.json

VSCode Extension FileWatcher detects change
    → sidebar refreshes list of diagrams
    → editor tab re-renders interactive flow diagram
    → user clicks node → Detail Panel opens
    → user clicks "Ask Claude" → pre-filled command sent to terminal
```

---

## Claude Code Skill Design

### Intent Intake (First Step)

Before reading any code, the skill asks two questions:

1. **Role** — New team member onboarding / Adding a new feature / Debugging a bug / Architecture review
2. **Focus** — Free text: "What do you most want to understand?" (e.g., "I want to understand the SQL generation pipeline")

These answers directly shape which flows are prioritized and how deep each node is explored.

### Exploration Depth Tiers

| Tier | Approx. Time | Best For |
|------|-------------|----------|
| Quick Scan | ~30s | First look, need the big picture |
| Deep Dive | ~3min | Understanding a specific flow |
| Full Report | ~10min | Onboarding, architecture review |

### Analysis Strategy

The skill explores from entry points outward, not from directory structure inward:

1. Identify entry points (`main.ts`, `index.js`, `app.py`, `cmd/`, HTTP handlers, etc.)
2. Expand top-level dependency graph (3 layers max)
3. Identify core business entities (models, interfaces, key types)
4. Locate "seams" — where the system talks to the outside world (HTTP, DB, queues, LLMs)
5. Trace 2–3 key flows from entry point through seams

### Senior Engineer Perspective (Built into Skill Prompt)

The skill prompt instructs Claude to reason through:

- "What would I tell a new team member first, after 6 months on this project?"
- "Which 20% of code explains 80% of the behavior?"
- "What would surprise a smart engineer here? Mark it explicitly."
- "What is obvious from the naming alone? Don't explain that."
- "For each node: does this description add more value than just reading the code? If not, don't write it."

### Git History Integration

For each key flow node, the skill reads `git log` for the relevant files to surface design intent:

> "Streaming output was introduced in March 2024 (commit abc123) to fix timeout issues on large queries"

### Skill File Structure

```
skills/
  explore-codebase/
    skill.md           ← main skill, reasoning framework prompt
    intake.md          ← intent intake dialogue template
    node-criteria.md   ← quality criteria: what deserves a node
    output-schema.md   ← JSON schema definition
```

---

## JSON Data Contract

All output written to `.codebase-explorer/report.json`:

```jsonc
{
  "meta": {
    "project": "chatbi-service",
    "generated_at": "2026-04-29T10:00:00Z",
    "version": "1.0",
    "git_commit": "abc123def",         // for staleness detection
    "tier": "deep-dive",
    "user_intent": "understand SQL generation pipeline"
  },

  // Layer 1: System summary
  "summary": {
    "description": "A LLM-powered BI Q&A system. Users ask questions in natural language; the system converts them to SQL and returns visualized results.",
    "stack": ["Python", "FastAPI", "LangChain", "PostgreSQL"]
  },

  // Layer 2: Architecture diagram
  "architecture": {
    "nodes": [
      {
        "id": "api",
        "label": "API Layer",
        "description": "FastAPI routing layer, handles HTTP requests and authentication",
        "files": ["src/api/routes.py"],
        "annotations": {}              // reserved for future user annotations
      }
    ],
    "edges": [
      { "from": "api", "to": "intent", "label": "calls" }
    ]
  },

  // Layer 4: Core flows (primary output)
  "flows": [
    {
      "id": "chat-to-sql",
      "title": "User Chat → SQL Generation",
      "description": "Complete pipeline from natural language input to SQL execution",
      "nodes": [
        {
          "id": "intent-recognition",
          "label": "Intent Recognition",
          "description": "Calls LLM to analyze user intent, extract entities and query dimensions. Uses structured output (Pydantic) to ensure consistent extraction — surprising because most similar systems use free-form JSON parsing here.",
          "tech": ["LangChain", "GPT-4", "Pydantic"],
          "code_snippet": "def recognize_intent(query: str) -> Intent:\n    return chain.invoke({\"input\": query})",
          "source_location": {
            "file": "src/services/intent.py",
            "line": 42
          },
          "git_insight": "Structured output introduced 2024-03 after free-form parsing caused 15% error rate in production",
          "annotations": {}
        }
      ],
      "edges": [
        { "from": "user-input", "to": "intent-recognition" }
      ]
    }
  ]
}
```

---

## VSCode Extension Design

### Layout

- **Sidebar Panel** — persistent, lists all generated diagrams with freshness status
- **Editor Tab** — opens on click, renders interactive flow diagram via ReactFlow
- **Detail Panel** — slides open on node click, shows description + code + tech tags + source link + Ask Claude

### Staleness Detection

The extension watches `.codebase-explorer/report.json` and compares `meta.git_commit` against current HEAD. If relevant files have changed since last run, the sidebar shows:

```
⚠️  User Chat → SQL Flow  may be outdated
    intent.py has 3 commits since last exploration
    [Re-explore this flow]
```

### Node Detail Panel

Each node click opens a panel containing:
- Description (rendered Markdown)
- Technology tags (color-coded by type: LLM / DB / business logic)
- Core code snippet (Shiki syntax highlighting, synced with VSCode theme)
- Source location link (clicks open file at exact line via `vscode.workspace.openTextDocument`)
- Git insight (if available)
- **Ask Claude** button

### Ask Claude (Terminal Handoff)

```typescript
const terminal = vscode.window.createTerminal('Claude Explorer');
terminal.sendText(
  `claude "Context: ${node.label} in ${node.source_location.file}:${node.source_location.line}\n\nCode:\n${node.code_snippet}\n\nQuestion: ${userQuestion}"`
);
terminal.show();
```

Claude Code runs in the project workspace directory, giving it full access to the codebase for follow-up exploration.

### Tech Stack

| Component | Choice |
|-----------|--------|
| Flow diagram | ReactFlow |
| Markdown rendering | react-markdown + remark-gfm |
| Code highlighting | Shiki (VSCode theme sync) |
| Styling | TailwindCSS + VSCode CSS variables |
| State management | Zustand |

---

## MVP Scope

**In scope:**
- Layer 1 (system summary), Layer 2 (architecture diagram), Layer 4 (core flows)
- Intent intake + 3 depth tiers
- Git insight extraction per node
- Staleness detection in sidebar
- Node detail panel with source jump
- Ask Claude terminal handoff

**Out of scope (future):**
- Node manual annotations written back to JSON
- Standalone HTML export for sharing
- Dependency coupling / circular dependency analysis
- Multi-repo / monorepo support
