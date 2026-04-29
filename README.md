# Study Project

This repository currently hosts the work for a Markdown-first codebase onboarding workflow built around two pieces:

- `codebase-explorer-vscode/`: a VS Code extension that renders onboarding reports inside an Explorer view and Webview panels
- `skills/explore-codebase/`: a companion Codex skill that analyzes a repository and writes `.codebase-explorer/report.json`

Together they provide a guided path from repository analysis to an in-editor onboarding experience.

## Repository Layout

```text
.
├── codebase-explorer-vscode/   # VS Code extension
├── docs/superpowers/           # specs and implementation plans
├── skills/explore-codebase/    # companion skill source
└── .claude/                    # local workspace settings
```

## Current Focus

- Markdown-first overview pages instead of card-heavy summaries
- Mermaid-backed architecture diagrams
- Flow navigation with node details, code snippets, and source jumps
- Terminal handoff for deeper follow-up investigation

## Main Components

### VS Code Extension

The extension watches `.codebase-explorer/report.json`, loads it into a sidebar tree, and opens Overview or Flow pages in a Webview. The current implementation lives under `codebase-explorer-vscode/src/`.

### Companion Skill

The `explore-codebase` skill inspects a target repository, builds an onboarding-oriented mental model, and emits a structured JSON report consumed by the extension.

## Development

```bash
cd codebase-explorer-vscode
npm install
npm test
npm run build
```

## Notes

- The Webview UI and terminal handoff still use the `Ask Claude` label in the current implementation.
- The repository itself is broader than the extension package, so the extension-specific README remains in `codebase-explorer-vscode/README.md`.
