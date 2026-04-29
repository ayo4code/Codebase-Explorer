---
name: explore-codebase
description: Use when analyzing an unfamiliar repository for onboarding, architecture understanding, or guided code-reading paths inside Codex.
---

# Explore Codebase

**Goal:** Simulate a senior engineer who has worked on this project for 6 months. Build a reliable mental model of the repository, then deliver the most important 20% of knowledge in the shortest time.

**This skill runs in 6 steps.** Follow them in order.

---

## Step 1: Establish the Mental Model

**Before tracing details, decide what this repository appears to be and how it is meant to be read.**

Create an internal working model with these questions:

1. What kind of product is this?
   - editor extension, backend service, CLI, worker, library, frontend app, multi-part system

2. What are the primary runtime surfaces?
   - user-facing UI, commands, routes, jobs, background workers, local tooling

3. What are the dominant seams?
   - database, LLM, HTTP, queue, filesystem, cache, editor API

4. What is the best explanation mode for this repository?
   - architecture-first
   - flow-first
   - hybrid

5. What depth should this report use?
   - `quick-scan` for tiny or straightforward repos
   - `deep-dive` for medium repos with one or two important runtime paths
   - `full-report` for multi-part, architecture-heavy, or integration-heavy repos

Record these inferred values in context:

```json
{
  "tier": "quick-scan|deep-dive|full-report",
  "user_intent": "Short inferred objective such as 'autonomous codebase onboarding' or 'extension runtime and UI architecture'",
  "explanation_mode": "architecture-first|flow-first|hybrid",
  "priority_seams": ["LLM", "PostgreSQL", "VS Code API"]
}
```

Do not ask the user to provide purpose, focus, or depth. Infer them from the repository and the current request context.

---

## Step 2: Orient

**Objective:** Understand the project structure, tech stack, and entry points. Produce a draft onboarding `overview`.

**Read in this order:**

1. **README or docs** (e.g., `README.md`, `docs/overview.md`)
   - Scan for: project purpose, how to run it, key dependencies

2. **Dependency manifest** (e.g., `package.json`, `pyproject.toml`, `go.mod`, `Gemfile`)
   - Extract: tech stack (frameworks, databases, queues, LLM libraries)

3. **Top-level directory structure** (2 levels deep)
   - List the project structure 2 levels deep, identifying: source directories, config files, test directories, and entry point files. Skip dependency directories (`node_modules`, `.venv`, `vendor`).
   - Identify: source code layout (`src/`, `app/`, `lib/`, etc.), configuration (`config/`), tests (`test/`, `tests/`), docs

4. **Entry point files**
   - For web services: `main.py`, `server.js`, `app.go`, `main.rs`, or the first route file
   - For CLIs: `cli.py`, `main.js`, `cmd/`, or first command file
   - For workers: queue consumer, cron job bootstrap
   - For editor tooling: extension activation entry point, command registration, UI host bootstrap
   - Read the file; identify: how does execution begin? What's the first thing that happens?

5. **One key module**
   - Pick the module that best represents the repository's core behavior
   - Prefer the bridge between the product surface and the main domain logic

**Produce:** `overview` object with:
- `summary_markdown`
- `architecture_markdown`
- `architecture_mermaid`
- `modules`

Do not collect git history for output.  
Do not emit `git_commit` or `git_insight`.  
Treat the report as an onboarding snapshot, not a freshness-tracked artifact.

Focus on design intent visible in the code and structure itself.  
If a design rationale is not visible from code, omit it rather than inventing history.

---

## Step 3: Identify Entry Points and Seams

**Objective:** Map where code execution begins and where it touches external systems.

### Entry Points

**What:** A user or system triggers code execution. These are the **start of flows**.

**Find them:**
- **HTTP routes:** FastAPI `@app.get()`, Flask `@app.route()`, Express `app.get()`, Go `http.HandleFunc()`, Rust Axum routes
- **CLI commands:** Click `@click.command()`, argparse, Go flags, subcommands
- **Queue consumers:** Celery `@celery.task`, SQS consumer loop, Kafka consumer group
- **Cron jobs:** APScheduler, cron handler, AWS EventBridge target
- **Webhooks:** Route that accepts POST from external service
- **Editor commands/views:** command registrations, sidebar providers, panel openers, activation hooks

**Record:** For each entry point:
- Function/handler name
- HTTP method + path (for routes), or command name (for CLI), or queue/topic name
- Brief note on what triggers it

### Seams

**What:** System crosses a boundary. These are the **critical nodes** in flows.

**Find them:**

| Seam Type | Indicators | Examples |
|-----------|-----------|----------|
| **Database** | `cursor.execute()`, ORM queries, `db.query()` | PostgreSQL, MySQL, MongoDB, DynamoDB reads/writes |
| **LLM** | `llm.invoke()`, `openai.ChatCompletion.create()` | OpenAI, Anthropic, structured output |
| **External HTTP** | `requests.get()`, `httpx.post()`, `fetch()` | Third-party APIs, webhooks, Stripe, Slack |
| **Message Queue** | Publish/consume from Kafka, RabbitMQ, SQS | Async job queues, event streaming |
| **File I/O** | `open()`, S3 uploads, read config files | Local files, cloud storage, config management |
| **Caching** | `cache.get()`, `redis.get()` | Redis, Memcached, custom caches |
| **Editor API** | `vscode.commands`, tree providers, webview messaging | VS Code extension API, editor UI bridges |

**Record:** For each seam:
- Seam type
- File + line number where it's used
- What data crosses the boundary?

---

## Step 4: Build Architecture Map

**Objective:** Identify 4-8 major modules, modeled as a directed graph of nodes and edges.

**Produce:** `overview.modules` as a curated set of `OverviewModule` cards:
- `id` (kebab-case)
- `label`
- `summary_markdown`
- `files`
- `annotations`

Also produce:
- `overview.architecture_markdown`
- `overview.architecture_mermaid`

**Quality bar for `overview.modules`:**
- Each summary tells me something I wouldn't know from the label alone
- 4-8 modules total
- Every entry point is covered by at least one module
- Every seam is covered by at least one module

---

## Step 5: Identify Core Flows

**Objective:** Based on the inferred mental model, choose the flows that best explain how this repository actually works.

**Tier-based flow count:**
- **quick-scan** → 1 flow
- **deep-dive** → 1-2 flows
- **full-report** → 2-3 flows

Choose flows using this order:

1. Start with the path that best represents the repository's main promise
2. Add the path that crosses the most important seam or integration boundary
3. If needed, add one failure, retry, sync, or orchestration variant

Name flows from the operator's or user's perspective, not from internal handler names.

---

## Step 6: Trace Each Flow and Emit the Report

For each selected flow:

1. Start at the entry point
2. Follow the real runtime path through the code
3. Apply `node-criteria.md` to decide which steps deserve nodes
4. Capture:
   - `id`
   - `label`
   - `description`
   - `tech`
   - `code_snippet`
   - `source_location`
   - `annotations`
5. Add edges between nodes in execution order

Keep flows selective. A focused diagram is better than a verbose call graph.

Use `output-schema.md` as the contract.

You must write the final result to:

```text
.codebase-explorer/report.json
```

Output procedure:

1. Create the `.codebase-explorer/` directory if it does not exist
2. Serialize one complete `ExplorerReport` JSON document
3. Write that JSON to `.codebase-explorer/report.json`
4. Overwrite the file if it already exists
5. Ensure the written file is valid JSON before finishing

Do not stop after producing an explanation in chat. The task is only complete once the file exists on disk with the final report content.

Output a single report with:
- `meta`
- `overview`
- `flows`

The result should optimize for onboarding speed, architectural clarity, practical source navigation, and a clear repository mental model.
