# Explore Codebase: Main Skill Prompt

**Goal:** Simulate a senior engineer who has worked on this project for 6 months. Deliver the most important 20% of knowledge in the shortest time, tuned to the user's role and intent.

**This skill runs in 7 steps.** Follow them in order.

---

## Step 1: Intent Intake

**Before analyzing any code, run the intake dialogue.**

1. Open `intake.md` and follow the three questions:
   - Role question → map to analysis emphasis
   - Focus question → identify user's specific interest
   - Depth question → choose tier (quick-scan / deep-dive / full-report)

2. Record outputs in context:
   ```json
   {
     "tier": "quick-scan|deep-dive|full-report",
     "user_intent": "User's stated purpose",
     "role": "onboarding|feature-or-bug|architecture-review|custom",
     "focus_flows": ["flow-id-1", "flow-id-2"],
     "tech_seams": ["LLM", "PostgreSQL", ...]
   }
   ```

3. Proceed to Step 2 only after intake is recorded.

---

## Step 2: Orient

**Objective:** Understand the project structure, tech stack, and entry points. Produce a draft `summary`.

**Read in this order:**

1. **README or docs** (e.g., `README.md`, `docs/overview.md`)
   - Scan for: project purpose, how to run it, key dependencies

2. **Dependency manifest** (e.g., `package.json`, `pyproject.toml`, `go.mod`, `Gemfile`)
   - Extract: tech stack (frameworks, databases, queues, LLM libraries)

3. **Top-level directory structure** (2 levels deep)
   - List the project structure 2 levels deep, identifying: source directories, config files, test directories, and entry point files. Skip dependency directories (node_modules, .venv, vendor).
   - Identify: source code layout (src/, app/, lib/, etc.), configuration (config/), tests (test/, tests/), docs

4. **Entry point files**
   - For web services: `main.py`, `server.js`, `app.go`, `main.rs`, or the first route file
   - For CLIs: `cli.py`, `main.js`, `cmd/`, or first command file
   - For workers: queue consumer, cron job bootstrap
   - Read the file; identify: how does execution begin? What's the first thing that happens?

5. **One key module** (related to user intent, if available)
   - If user mentioned a flow or tech seam, read the main file in that module
   - Example: if user asked about SQL generation, read `src/sql_generator.py`

**Produce:** `summary` object with:
- `description` (2-4 sentences): Insight-first overview of what this project does, tech stack, and any surprising architectural choices
- `stack` (array): Major technologies in order of importance (e.g., `["Python", "FastAPI", "LangChain", "PostgreSQL", "Redis"]`)

**Quality criteria for description:**
- Specific to this codebase (not generic)
- Highlight surprising details (e.g., "uses server-sent events for streaming results, not polling")
- Connect to tech stack (why these choices?)
- If you find a README, the description should improve on the README by adding architectural insight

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

**Record:** For each entry point:
- Function/handler name
- HTTP method + path (for routes), or command name (for CLI), or queue/topic name
- Brief note on what triggers it

### Seams

**What:** System crosses a boundary. These are the **critical nodes** in flows.

**Find them:**

| Seam Type | Indicators | Examples |
|-----------|-----------|----------|
| **Database** | `cursor.execute()`, ORM queries, `db.query()`, migrations | PostgreSQL, MySQL, MongoDB, DynamoDB reads/writes |
| **LLM** | `llm.invoke()`, `openai.ChatCompletion.create()`, LangChain chains | OpenAI, Anthropic, LLaMA, structured output |
| **External HTTP** | `requests.get()`, `httpx.post()`, `fetch()`, webhook calls | Third-party APIs, webhooks, Stripe, Slack |
| **Message Queue** | Publish/consume from Kafka, RabbitMQ, SQS, Redis pub/sub | Async job queues, event streaming |
| **File I/O** | `open()`, S3 uploads, read config files | Local files, cloud storage, config management |
| **Caching** | `cache.get()`, `redis.get()`, in-memory cache | Redis, Memcached, custom caches |

**Record:** For each seam:
- Seam type (database, LLM, HTTP, queue, file, cache)
- File + line number where it's used
- What data crosses the boundary?

**Output:** Create a list. Example:
```
Entry Points:
- POST /api/query (user submits question)
- GET /api/results (user polls for results)
- CLI: codebase-explorer analyze

Seams:
- PostgreSQL: src/db/executor.py:31 (execute user's query, stream results)
- LLM: src/services/intent.py:42 (classify user intent)
- Redis: src/cache/embedding_cache.py:18 (cache embeddings)
- HTTP: src/llm/client.py:50 (call OpenAI)
```

---

## Step 4: Build Architecture Map

**Objective:** Identify 4-8 major modules, modeled as a directed graph of nodes and edges.

**Definition of a module:**
- A coherent unit of responsibility (one clear job)
- Has a defined interface (other code calls it via specific functions/methods)
- Not one-per-file (aim for 4-8 total, not 20+)

**Criteria for a good module:**
1. Could be replaced as a unit (e.g., "swap PostgreSQL for MongoDB" = one module)
2. Other modules depend on it through a clear contract
3. Interesting enough to understand: surprising implementation, seam, or risk

**Find them:**

1. **Group files by responsibility** — Do these files always work together?
   - Example: `src/intent/classifier.py`, `src/intent/entities.py`, `src/intent/models.py` → `"intent"` module
   - Example: `src/db/executor.py`, `src/db/schema.py`, `src/db/introspector.py` → `"database"` module

2. **Name from the outside in** — How would a caller describe it?
   - Not: "the query execution layer" (too generic)
   - Yes: "SQL executor with streaming and timeout protection"
   - File path can suggest the name: `src/intent/` → "Intent Recognition", `src/db/` → "Database Layer"

3. **Identify edges** — What modules call what?
   - Trace entry points: which modules do they touch first?
   - Trace seams: which modules hit external systems?
   - Draw arrows: "API Layer" → "Intent Recognition" → "SQL Generator" → "Database"

**Produce:** `architecture` object with:
- `nodes`: List of `ArchNode` (id, label, description, files)
  - `id` (kebab-case): "api-layer", "intent-recognition", "sql-generator", "database"
  - `label`: "API Layer", "Intent Recognition", "SQL Generator", "Database"
  - `description` (1-2 sentences): What does it do? Any surprising implementation?
  - `files`: List of source files implementing it
  - `annotations`: Empty object `{}`

- `edges`: List of `Edge` (from, to, label)
  - `from`/`to`: node IDs
  - `label`: e.g., "routes question", "executes query", "fetches schema"

**Quality bar for `architecture.nodes`:**
- Each description tells me something I wouldn't know from the label alone
- 4-8 nodes total (not 2, not 20)
- Every entry point is covered by at least one node
- Every seam is covered by at least one node

---

## Step 5: Identify Core Flows

**Objective:** Based on tier and user intent, pick which flows to trace in detail.

**Tier-based flow count:**
- **quick-scan** → 1 flow (the primary happy path)
- **deep-dive** → 1-2 flows (primary + one edge case or secondary)
- **full-report** → 2-3 flows (primary + variants + edge case)

**Choosing flows:**

1. **Start with user intent** — Did they ask about a specific flow?
   - User: "How does the question become SQL?" → Flow: "User question to SQL execution"
   - User: "What happens on error?" → Flow: "Error handling and retry"
   - This becomes flow #1

2. **Add coverage flows** (for deep-dive and full-report):
   - If primary flow is happy path, add an error/retry flow
   - If primary is synchronous, add an async/background variant
   - If primary is write, add a read flow

3. **Name flows from the user's perspective:**
   - ✅ "User asks question → receives SQL result"
   - ✅ "Query timeout → error message shown"
   - ❌ "POST /query handler"
   - ❌ "sql_generator.generate() function"

**Record:** For each flow:
- Flow ID (kebab-case): "user-question-to-sql"
- Flow title: "User Question to SQL Result"
- Entry point(s) (from Step 3)
- Seams involved (from Step 3)
- Approximate node count (to expect in Step 6)

**Example output:**
```
Flow 1 (primary):
- ID: user-question-to-sql
- Title: User Question to SQL Execution
- Entry: POST /api/query
- Seams: LLM (intent), PostgreSQL (query), Redis (cache)
- Expected nodes: 5-8

Flow 2 (error case, deep-dive only):
- ID: timeout-error-recovery
- Title: Query Timeout and Retry Logic
- Entry: Timeout event in executor
- Seams: Error logging, retry scheduling
- Expected nodes: 4-6
```

---

## Step 6: Trace Each Flow

**Objective:** For each flow, trace from entry point to exit. Build detailed node descriptions. Apply `node-criteria.md` ruthlessly.

**For each flow:**

### A. Trace the path

1. Start at the entry point (HTTP route, CLI command, queue consumer, etc.)
2. Follow the code path:
   - Which functions are called?
   - Which modules are entered?
   - Which seams (DB, LLM, HTTP) are crossed?
3. Record the sequence: function A → function B → database query → function C → HTTP response

### B. Identify candidate nodes

A candidate node is any function, seam, or logical step in the path.

**Check against `node-criteria.md`:**
- Include if: surprising implementation, technology seam, non-trivial transformation, known risk, entry/exit point
- Omit if: just paraphrases the function name, standard boilerplate, mergeable into adjacent node

**Senior engineer mindset:**
- "Would I be surprised by this code if I read it for the first time?"
- "What's the one thing someone MUST understand to avoid mistakes here?"
- "Is the interesting part the code, or the WHY (from git history)?"

If `tech_seams` from intake is non-empty, nodes that cross those seam types warrant expanded descriptions and should prioritize including `code_snippet` and `git_insight`.

### C. Write each node

For each included node, write a `FlowNode` with:

| Field | How to Fill |
|-------|-------------|
| `id` | Kebab-case unique ID within this flow: "intent-recognition", "schema-fetch", "sql-execution" |
| `label` | Human-readable name: "Intent Recognition", "Schema Fetch", "SQL Execution" |
| `description` | **2-4 sentences, insight-first.** See quality criteria below. |
| `tech` | Technologies used in this step: `["sentence-transformers", "Redis"]` for caching steps, `["PostgreSQL"]` for DB steps. **Only non-obvious tech.** Empty array for user input or external data. |
| `code_snippet` | 3-8 lines of real code that reveals the "why", or `null` if no code. See guidance below. |
| `source_location` | Object: `{"file": "src/intent/classifier.py", "line": 42}`, or `null` if no code. |
| `git_insight` | Commit reference + insight (1 line), or `null`. See guidance below. |
| `annotations` | Empty object: `{}` |

### D. Write descriptions (quality criteria)

**Insight-first (2-4 sentences):** Start with what might surprise a new reader.

**Examples:**

Bad:
- "Intent classifier processes questions"

Good:
- "Questions are converted to dense vector embeddings. The system uses cosine similarity thresholding (0.85) rather than a classification head — this is surprising because most similar systems use a classifier, but this approach allows graceful handling of novel intents. If similarity drops below 0.85, the system returns 'UNKNOWN_INTENT' instead of guessing."

---

### E. Select code snippets

**When to include:**
- Processing steps (parsing, classification, generation, execution)
- System steps with surprising or non-obvious implementations
- Technology seams (but only if the code reveals the design choice)

**When to use null:**
- External inputs (user input, webhook events, database records)
- Steps without a single canonical code location
- High-level orchestration without revealing detail

**Selection (3-8 lines):**
- Show the design decision or surprising detail
- Use real syntax, not pseudo-code
- Avoid boilerplate; focus on the core choice
- Include comments if they explain the "why"

**Good example (reveals why we use threshold):**
```python
embedding = model.encode(question)
matches = cache.similar_vectors(embedding, threshold=0.85)
if not matches:
    intent = classifier.predict(embedding)
    cache.store(question, embedding, intent)
```

**Bad example (no insight):**
```python
embedding = model.encode(question)
intent = classify(embedding)
```

---

### F. Capture git insights

**When to include:**
- Performance improvements: "Commit 7c3a2f: Reduced embedding computation cost by 60% with semantic cache"
- Bug fixes that shaped design: "Commit 5a8e1b: Added structured output mode, reduced invalid SQL rate from 8% to 1.2%"
- Critical architectural decisions: "Commit 9d4c2e: Implemented query timeout to prevent runaway operations"

**When to use null:**
- Initial implementation or straightforward logic
- No meaningful git history
- External dependencies (user input, webhooks)

**How to extract:**
1. For key files in this node, run: `git log --oneline --follow src/path/to/file.py | head -10`
2. Look for commits with `fix:`, `feat:`, `perf:`, or meaningful messages
3. Read the commit: `git show <hash>`
4. Ask: "Does this commit explain why the code is written this way?"
5. Summarize (1 line): "Commit abc123: [what changed] — [why it mattered]"

**Format options:**
- `"Commit abc123def: Description"`
- `"Commit (2026-01-15): Description (when hash unavailable)"`
- `"2024-03-15: Description (when date is clearer)"`

**Example:**
- ✅ `"Commit 7c3a2f: Reduced embedding computation cost by 60% with semantic cache"`
- ✅ `"Commit 5a8e1b: Added structured output mode, reduced invalid SQL rate from 8% to 1.2%"`
- ✅ `"2024-05-02: Implemented query timeout to prevent runaway operations"`

---

### G. Build flow edges

For each transition between nodes, create an `Edge`:
- `from`: source node ID
- `to`: target node ID
- `label` (optional): e.g., "routes question", "executes query", "streams results"

**Produce:** `Flow` object with:
- `id`, `title`, `description`
- `nodes`: Array of `FlowNode` (4-10 per flow, per quality bar)
- `edges`: Array of `Edge` representing transitions

---

## Step 7: Write Output

**Objective:** Generate the report JSON file and validate it.

### A. Create directory

```bash
mkdir -p .codebase-explorer
```

### B. Get git commit

```bash
git rev-parse HEAD
```

Record the full hash for `meta.git_commit`.

### C. Write report.json

Create `.codebase-explorer/report.json` with structure:

Set nullable fields to null (not omit them) when not applicable.

```json
{
  "meta": {
    "project": "<project name>",
    "generated_at": "<ISO 8601 timestamp>",
    "version": "1.0",
    "git_commit": "<commit hash from git rev-parse>",
    "tier": "<quick-scan|deep-dive|full-report>",
    "user_intent": "<user's stated purpose>"
  },
  "summary": {
    "description": "<2-4 sentences>",
    "stack": ["<tech>", "<tech>", ...]
  },
  "architecture": {
    "nodes": [
      {
        "id": "node-id",
        "label": "Node Label",
        "description": "1-2 sentence description",
        "files": ["src/path/to/file.py", ...],
        "annotations": {}
      },
      ...
    ],
    "edges": [
      {
        "from": "node-id",
        "to": "node-id",
        "label": "relationship"
      },
      ...
    ]
  },
  "flows": [
    {
      "id": "flow-id",
      "title": "Flow Title",
      "description": "1-2 sentence flow description",
      "nodes": [
        {
          "id": "node-id",
          "label": "Node Label",
          "description": "2-4 sentence description",
          "tech": ["<tech>", "<tech>"],
          "code_snippet": null,
          "source_location": null,
          "git_insight": null,
          "annotations": {}
        },
        ...
      ],
      "edges": [
        {
          "from": "node-id",
          "to": "node-id",
          "label": "transition label"
        },
        ...
      ]
    },
    ...
  ]
}
```

See `output-schema.md` for detailed field definitions.

### D. Validate JSON

```bash
python3 -m json.tool .codebase-explorer/report.json > /dev/null && echo "Valid JSON"
```

If invalid, fix and re-validate.

### E. Spot-check report

Before finishing, manually verify:
- [ ] All node IDs are unique within their scope (flow or architecture)
- [ ] All edge `from`/`to` reference existing node IDs
- [ ] No node description just paraphrases the label
- [ ] At least one surprising implementation or seam per flow
- [ ] git_insights only on complex/changed code (not straightforward logic)
- [ ] code_snippets reveal "why", not "what"
- [ ] Stack is 5-10 technologies, ordered by importance
- [ ] Timestamp is valid ISO 8601

---

## Quality Bar Before Finishing

**Re-read all nodes in each flow. Ask:**

1. **Paraphrase test:** Remove the node label. Does the description still tell me something meaningful?
   - If no → rewrite or omit the node

2. **Surprise test:** Would a smart engineer guess this implementation from the function name alone?
   - If no → include it (it's surprising)
   - If yes and not a seam → consider omitting

3. **Seam test:** Does this node cross a system boundary (DB, LLM, HTTP, queue, file, cache)?
   - If yes → must include (even if straightforward)

4. **Missing anything?** 
   - Did we include every entry/exit point?
   - Did we capture all major seams?
   - Are there surprising implementations we haven't highlighted?

5. **Too much?**
   - Can any two adjacent nodes be merged without losing meaning?
   - Is the node count within tier range? quick-scan: 4-6, deep-dive: 5-8, full-report: 7-10. (Flag as concern if >12)

**Fix issues found, then finalize.**

---

## Example: Full Trace for One Flow

**Flow:** "User Question to SQL Result"

**Entry point:** `POST /api/query` in `src/api/routes.py:25`

**Trace:**
1. Route handler receives question
2. Calls `intent_classifier.recognize()` → LLM call
3. Calls `schema_fetcher.fetch()` → PostgreSQL query
4. Calls `sql_generator.generate()` → LLM call
5. Calls `executor.execute()` → PostgreSQL query + timeout
6. Returns results via SSE

**Candidate nodes:**
- Route handler (entry point) → INCLUDE
- Intent classifier → INCLUDE (LLM seam, structured output is surprising)
- Schema fetcher → INCLUDE (non-trivial filtering, optimization)
- SQL generator → INCLUDE (retry logic, fallback chain)
- Executor → INCLUDE (timeout, streaming, edge case)
- Response formatting → OMIT (just paraphrasing "format response")

**Final nodes: 5**
- Request received
- Intent Recognition
- Schema Fetch
- SQL Generation with Retry
- SQL Execution with Timeout

---

## Commits on Completion

When the report is finalized and validated:

```bash
git add .codebase-explorer/report.json
git commit -m "docs: add codebase explorer report"
```

Done! The VSCode Extension can now read `.codebase-explorer/report.json` and render diagrams + flows.
