# Codebase Explorer Markdown-First Redesign

**Date:** 2026-04-29  
**Status:** Draft for review

## Overview

This redesign shifts Codebase Explorer from a mixed "graph UI + detail sidebar + git freshness" tool into a Markdown-first code reading experience with one remaining graphical affordance: the core flow diagram.

The product goal changes in two ways:

1. Remove all git-derived behavior and language from the product.
2. Make the reading experience feel closer to modern AI-assisted developer tools such as Cursor chat: rich Markdown, code blocks, source reference cards, and cleaner visual hierarchy.

The plugin will keep interactive flow navigation, but all explanation surfaces will move toward structured Markdown presentation.

## Product Changes

### 1. Remove Git Features Completely

The following are removed end-to-end:

- `meta.git_commit`
- node-level `git_insight`
- stale detection in the extension host
- stale warnings in sidebar and webview
- any user-visible wording about outdated reports

This removal applies to:

- the skill prompt
- the report schema
- the TypeScript report types
- the parser
- extension host logic
- sidebar labels/tooltips
- webview state and rendering

The report becomes a snapshot of understanding, not a freshness-tracked artifact.

### 2. Merge Summary and Architecture into One Overview

The current split between `Summary` and `Architecture` becomes a single entry:

- `Overview`

`Overview` is rendered as one Markdown-first page containing:

- system summary
- architectural explanation
- Mermaid architecture diagram
- curated module cards / sections

This page should feel like a compact onboarding note, not like a collection of unrelated widgets.

### 3. Keep Flow Diagram as the Only Graphical Navigation Surface

`Core Flows` remain in the sidebar.

Each flow still opens an interactive ReactFlow diagram, because this is the most useful spatial navigation affordance in the current product. However:

- the flow title and description become Markdown-rendered content
- node detail content becomes Markdown-first
- code display becomes part of a card-based reading surface
- source references become dedicated source cards instead of plain inline links

The graph remains a navigation map, not the primary explanation surface.

### 4. Make Explanation and Code Presentation Markdown-First

User-visible content should render consistently as Markdown wherever possible:

- overview summary
- overview architecture explanation
- flow descriptions
- node descriptions
- code blocks
- source references

The visual goal is a unified reading surface, not separate styles for prose, snippets, and metadata.

## New Report Shape

The current report structure will be revised from:

- `summary`
- `architecture`
- `flows`

to:

- `meta`
- `overview`
- `flows`

### Meta

Keep:

- `project`
- `generated_at`
- `version`
- `tier`
- `user_intent`

Remove:

- `git_commit`

### Overview

Add an `overview` object:

```json
{
  "overview": {
    "summary_markdown": "...",
    "architecture_markdown": "...",
    "architecture_mermaid": "flowchart TD ...",
    "modules": [
      {
        "id": "extension-host",
        "label": "Extension Host Runtime",
        "summary_markdown": "...",
        "files": ["codebase-explorer-vscode/src/extension.ts"],
        "annotations": {}
      }
    ]
  }
}
```

Purpose of each field:

- `summary_markdown`: onboarding-oriented high-level project description
- `architecture_markdown`: architectural narrative and trade-offs
- `architecture_mermaid`: Mermaid diagram source for the overview page
- `modules`: curated conceptual modules shown as cards or sections

### Flows

Flows remain, but they become more document-oriented:

- `description` becomes Markdown-capable
- node `description` becomes Markdown-capable
- `git_insight` is removed
- source location stays because source linking remains valuable

Node shape becomes:

```json
{
  "id": "open-flow-command",
  "label": "Open Flow Command",
  "description": "Markdown text...",
  "tech": ["VS Code Extension API"],
  "code_snippet": "const x = ...",
  "source_location": {
    "file": "codebase-explorer-vscode/src/extension.ts",
    "line": 84
  },
  "annotations": {}
}
```

## Skill Changes

The `skills/explore-codebase` package must be updated so the skill generates the new schema.

### Prompt Changes

The skill should:

- stop collecting git history for output
- stop producing git-related commentary
- generate a merged `overview`
- generate `architecture_mermaid`
- generate module-level Markdown summaries
- continue producing curated flows

### Output Quality Changes

The skill should optimize for:

- onboarding readability
- Markdown quality
- Mermaid clarity
- concise module boundaries
- fewer decorative facts, more interpretive guidance

### Files to Update

- `skills/explore-codebase/skill.md`
- `skills/explore-codebase/node-criteria.md`
- `skills/explore-codebase/output-schema.md`
- possibly `skills/explore-codebase/intake.md` only if wording needs adjustment

## Extension Changes

### Sidebar

The sidebar becomes:

- `Overview`
- `Core Flows`
  - child entries: each flow

`Architecture` disappears as a separate root item.

Sidebar descriptions should remain concise. Since git is removed, no stale/outdated states remain.

### Extension Host

`extension.ts` will:

- stop computing current git commit
- stop comparing report freshness
- stop passing stale state into UI
- continue watching `.codebase-explorer/report.json`
- continue opening `Overview` and flow panels

The extension host becomes simpler and more deterministic.

### Report Parser

`reportParser.ts` will:

- remove `isReportStale`
- stop expecting git-related fields
- validate the new `overview` field exists

## UI Changes

### Overview Page

Add a new `OverviewPage` component that replaces the split Summary/Architecture surface.

It renders:

1. summary Markdown
2. architecture Markdown
3. Mermaid diagram
4. module cards

This page should read top-to-bottom like a guided architecture brief.

### Markdown Renderer

Introduce a shared Markdown rendering component for consistent typography and block rendering across:

- overview
- flow descriptions
- node descriptions
- code or source reference blocks where appropriate

This renderer should become the default way to show explanatory text.

### Source Card

Replace the current plain source link with a Cursor-style source card:

- filename
- line number
- optional short preview or label
- click action to open the source

The card should look like a citation/reference object, not just a hyperlink.

### Node Detail

`NodeDetail` will be redesigned into a cleaner card stack:

- title
- categorized tech pills
- Markdown explanation
- code card
- source card
- Ask Claude action

The goal is to feel like a reading assistant panel rather than an inspector drawer.

### Flow Page

Each flow page remains split conceptually into:

- graph area
- explanation area

But the explanation area should feel more modern:

- richer spacing
- Markdown content
- cleaner card boundaries
- less “form panel” appearance

## Markdown and Mermaid Rendering

### Markdown

Markdown rendering should be consistent across overview and flow detail surfaces. This includes:

- headings
- lists
- emphasis
- inline code
- fenced code blocks

### Mermaid

`architecture_mermaid` should be rendered directly inside the Overview page.

The Mermaid chart is documentation-first, not interactive graph navigation. If Mermaid fails to render, the raw diagram source should still be recoverable for debugging, but the normal user path should show the rendered diagram.

## README for VS Code Marketplace

Add a proper `codebase-explorer-vscode/README.md` for Marketplace publishing.

It should include:

- product summary
- what problem it solves
- how it works
- what the JSON report contains
- how to generate the report with the `explore-codebase` skill
- screenshots / placeholders section
- install and run instructions
- current scope / limitations

The README should match the redesigned product, not the older Summary/Architecture/stale-report model.

## File-Level Implementation Scope

Expected implementation changes:

- `codebase-explorer-vscode/src/webview/app/types/report.ts`
- `codebase-explorer-vscode/src/reportParser.ts`
- `codebase-explorer-vscode/src/extension.ts`
- `codebase-explorer-vscode/src/sidebar/ExplorerProvider.ts`
- `codebase-explorer-vscode/src/sidebar/ExplorerItem.ts`
- `codebase-explorer-vscode/src/webview/WebviewManager.ts`
- `codebase-explorer-vscode/src/webview/app/App.tsx`
- `codebase-explorer-vscode/src/webview/app/components/NodeDetail.tsx`
- `codebase-explorer-vscode/src/webview/app/components/FlowDiagram.tsx`
- `codebase-explorer-vscode/src/webview/app/components/SummaryCard.tsx` or replacement/removal
- `codebase-explorer-vscode/src/webview/app/components/ArchDiagram.tsx` or replacement/removal
- new components such as `OverviewPage`, `MarkdownRenderer`, `SourceCard`
- `skills/explore-codebase/*`
- `codebase-explorer-vscode/README.md`

## Testing and Verification

Verification should cover:

- report parsing against the new schema
- sidebar rendering with `Overview` + `Core Flows`
- command routing to overview and flow panels
- Markdown rendering in overview and node detail
- Mermaid rendering path
- source card click to open file/line
- Ask Claude terminal handoff still working
- build succeeds
- end-to-end manual smoke test in Extension Development Host

## Risks

### Schema Migration Risk

The extension and skill currently evolve together in this repo, but once published, schema drift becomes more visible. The parser must fail clearly when an old report shape is loaded.

### Mermaid Integration Risk

Mermaid rendering introduces browser-side complexity and CSP/resource considerations that do not exist in the current architecture panel.

### Layout Complexity Risk

If the flow page keeps the graph and a large Markdown panel simultaneously, the layout can become cramped. The redesign should keep hierarchy clear and avoid recreating a narrow inspector feel.

## Recommendation

Implement this redesign in one coordinated pass:

1. update schema and skill output
2. simplify extension host by removing git/stale logic
3. replace overview surfaces with Markdown + Mermaid
4. redesign node/source presentation as modern cards
5. write Marketplace README against the new UX

This sequencing minimizes time spent supporting both old and new report formats at once.
