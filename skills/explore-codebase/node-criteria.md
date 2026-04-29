# Node Quality Criteria

Before adding a node to a flow, evaluate it against these criteria. A node deserves inclusion if it meets at least one "Include" criterion AND doesn't clearly violate an "Omit" criterion. When in doubt, omit. A focused diagram with 5 precise nodes beats a comprehensive diagram with 10 approximate ones.

---

## Include a Node If:

### 1. Surprising Implementation

The code does something a smart engineer wouldn't predict from the function name or context alone.

**Examples of surprising:**
- A caching layer that's non-obvious from the function name (e.g., "get_user_profile" actually checks Redis before hitting the DB)
- Streaming output when you'd expect batch (e.g., "execute_query" streams results back via Server-Sent Events, not returning an array)
- Retry logic with exponential backoff that's critical to understand behavior
- Feature flags or A/B testing conditions that silently change behavior
- Async/queue-based processing where you'd expect synchronous
- Dynamic computation that's parameter-driven (e.g., chunk size computed from runtime config, not hardcoded)

**Code snippet test:**
Ask: "Would someone reading the function name guess this implementation?" If no, it's surprising.

### 2. Technology Seam

This is where the system crosses a system boundary — a point where an internal component talks to something external.

**Examples:**
- **LLM calls** — "intent_classifier" calling GPT-4 via LangChain
- **Database queries** — any SQL execution, schema introspection, ORM session management that changes state
- **External HTTP calls** — API gateway, third-party service calls, webhooks
- **Message queues** — publishing/consuming from Kafka, RabbitMQ, SQS, Redis pub/sub
- **File I/O** — reading config files, writing logs, uploading to cloud storage
- **Caching layers** — Redis, in-memory caches that bridge local and external state

**Seam identification test:**
Does this function touch the network, filesystem, or another persistent system? If yes, it's a seam.

### 3. Non-Trivial Transformation

Data changes shape in a way that has design implications for downstream code.

**Examples:**
- **Parsing/unpacking** — raw SQL query string becomes a validated Pydantic model with typed fields
- **Aggregation** — individual events collected and batched before being published
- **Filtering/selection** — schemas fetched from the database are filtered by relevance before being passed to the LLM
- **Normalization** — user input cleaned, deduplicated, or mapped to canonical form
- **Serialization** — business object converted to JSON for transport, with careful field selection

**Design implications test:**
Ask: "Does downstream code depend on the specific shape of data after this transformation?" If yes, it's non-trivial.

Bad example: "validate_email — ensures email is valid" (trivial, just true/false)

Good example: "parse_intent — converts raw user question to structured Intent with extracted entities, type hints, and confidence scores" (non-trivial because downstream SQL generation depends on specific Intent fields)

### 4. Known Risk or Complexity

Git history shows this code has been changed frequently, had bugs, or contains comments explaining non-obvious constraints.

**Examples of what to look for in git history:**
- Commits with words like "fix" in context of this function appear more than once
- Multiple refactors or performance optimizations
- Comments in the code starting with "WARNING:", "CAUTION:", or "NOTE:"
- Complex conditional logic with branches for "edge cases"
- Hardcoded values that appear to be workarounds (e.g., `timeout = 30` with a comment explaining it was tuned for production)

**How to identify:**
Run: `git log --oneline --follow src/path/to/file.py | head -20`

If you see >3 commits touching this function in the last 6 months, or a commit message containing "fix", "bug", "crash", or "timeout", it's worth flagging.

### 5. Entry/Exit Point

The start and end of a flow are **always** included, regardless of complexity.

**Start points:**
- HTTP route handler that accepts a user request
- CLI command entrypoint
- Message queue consumer
- Cron job handler
- Webhook receiver

**End points:**
- HTTP response (whether success or error)
- Data written to database
- Message published to queue
- File written
- UI component rendered

---

## Omit a Node If:

### 1. Description Would Just Paraphrase the Function Name

The description adds no insight beyond the function name.

**Bad (OMIT):**
- "authenticate_user — authenticates the user"
- "validate_request — validates the request"
- "parse_json — parses JSON data"
- "cache_result — caches the result"

**Good (INCLUDE):**
- "authenticate_user — validates JWT token against secret key, rejects if expired, returns user ID for downstream authorization checks"
- "validate_request — applies Pydantic schema validation, returns detailed error messages that guide user to correct malformed queries (vs. generic 400)"
- "parse_json — converts raw JSON response to Pydantic model, with custom error handling for malformed nesting (common in this API)"

**Test:**
Remove the function name. Does the description still tell you something meaningful about what the code does? If no, it's just paraphrasing.

### 2. Standard Framework Boilerplate

The code is standard practice for a framework, not specific to this codebase.

**Examples to omit:**
- "dependency_injection" — FastAPI's standard dependency injection pattern, nothing unusual here
- "orm_session_manager" — standard SQLAlchemy session initialization, not surprising
- "csrf_middleware" — standard CSRF protection middleware, every Django app has this
- "error_response_formatter" — standard error formatting, no custom logic

**Boilerplate test:**
Could a new engineer implement this from framework documentation without looking at the codebase? If yes, and it's not critical to the flow, omit it.

**Exception:** If the boilerplate is configured in a surprising way (e.g., "FastAPI dependency injection with custom scoping for LLM rate limiting"), include it.

### 3. Mergeable into Adjacent Node

The node's entire purpose can be understood by merging its description into an adjacent node without losing meaning.

**Bad example (should merge):**
- Flow: User Input → Parse Input → Validate Input → Intent Recognition
- Parse and Validate could be one node: "Parse & validate user input, ensuring..."

- "parse_input — converts raw string to dict"
- "validate_input — checks for required fields"

These are steps in data preparation, but neither adds independent insight. Merge into one: "Parse and validate user input — ensures required fields are present before intent classification"

**Good example (keep separate):**
- "fetch_schemas — loads relevant database tables from PostgreSQL"
- "rank_schemas — sorts schemas by semantic relevance to user intent using embeddings"

These are separate seams/decisions worth understanding independently.

---

## code_snippet Selection Criteria

For each node that includes a code snippet, follow these rules:

### Length
- **3–8 lines maximum**
- Include the innermost logic, not wrapper boilerplate

### Content (Pick the Right Lines)

**Reveal the WHY, not the WHAT:**

Bad (reveals what, not why):
```python
def process_data(data):
    return transform(data)
```

Good (reveals the decision):
```python
def process_data(data):
    # Use cached embeddings to avoid recomputation
    cached = embedding_cache.get(data.hash())
    if cached:
        return cached
    result = model.encode(data)
    embedding_cache.store(data.hash(), result)
    return result
```

### Content (Pick the Key Decision)

If the interesting part is a single configuration value or flag, include just that with context:

```python
# Reveals: why we timeout at 30s specifically
cur.execute("SET statement_timeout = '30s'")
cur.execute(sql)
```

vs. the entire function body.

### Content (Avoid Setup Boilerplate)

Skip imports, function signature, early return guards, and standard error handling unless they reveal the design choice.

Bad:
```python
def recognize_intent(query: str) -> Intent:
    logger.info("Starting intent recognition")
    if not query or len(query) > 10000:
        raise ValueError("Invalid input")
    result = chain.invoke({"input": query})
    logger.info("Intent recognized")
    return result
```

Good:
```python
def recognize_intent(query: str) -> Intent:
    chain = prompt | llm.with_structured_output(Intent)
    return chain.invoke({"input": query})
```

The good snippet reveals that we use Pydantic-constrained output (structured), which is the design decision.

### When to Use null

Set `code_snippet` to null in these cases:
- **External inputs** — user input, webhook events, database records being read (not queried/transformed)
- **High-level orchestration** — "orchestration step that calls sub-steps" with no revealing code
- **Steps without a single source location** — logical steps that span multiple files in a way that doesn't compress to 8 lines

---

## git_insight Selection Criteria

For each node, decide whether to include a git insight.

### When to Include

Include a git_insight if it explains **why** the current implementation exists or clarifies a constraint:

**1. Performance improvements:**
```
"Commit 7c3a2f (2024-03-15): Switched from full schema introspection to lazy loading, cutting schema fetch time by 80% for large databases"
```

**2. Bug fixes that shaped design:**
```
"Commit 5a8e1b (2024-02-20): Added structured output mode (Pydantic), reduced invalid SQL generation from 8% to 1.2% in production"
```

**3. Critical architectural decisions:**
```
"Commit 9d4c2e (2024-05-02): Implemented query timeout to prevent runaway operations; prior to this, some queries would hang indefinitely"
```

**4. Fallback or defensive logic:**
```
"Commit 3f6a1c (2024-01-10): Added fallback chain when LLM generation fails, improved overall success rate to 99.2%"
```

### When to Omit (null)

- **Initial implementation** — the code has no interesting history, just straightforward logic
- **Recent commits with no context** — "fix typo", "refactor variable name" (not insightful)
- **No git history available** — new files or commits not yet in the repo
- **External dependencies** — user input, webhook payloads, third-party API responses

### How to Extract

1. **Identify the key files** for this node (usually 1-3 source files)
2. **Run git log:**
   ```bash
   git log --oneline --follow src/services/intent.py | head -15
   ```
3. **Look for meaningful commits:** commits with specific keywords
   - `fix:`, `feat:`, `perf:`, `refactor:` (if followed by insight)
   - Commits that changed the function signature or core logic
4. **Read the commit details:**
   ```bash
   git show abc123  # read the full diff
   ```
5. **Ask:** "Does this commit explain why the code is written this way, or reveal a constraint I should know about?"
6. **Summarize in 1 line:** "Commit abc123: [what changed] — [why it mattered]"

### Format

Choose the format that's most natural:
- `"Commit abc123def: Description of what changed and why"`
- `"Commit (2026-01-15): Description when commit hash is unavailable"`
- `"2024-03-15: Description when date is clearer than hash"`

Examples:
- ✅ `"Commit 7c3a2f: Reduced embedding computation cost by 60% with semantic cache"`
- ✅ `"Commit 5a8e1b: Added structured output mode, reduced invalid SQL rate from 8% to 1.2%"`
- ✅ `"2024-05-02: Implemented query timeout to prevent runaway operations"`
- ❌ `"Fixed a bug"` (no insight)
- ❌ `"Updated dependencies"` (not relevant to this node's design)

---

## Examples: Node Description Quality

### Bad Node Descriptions

**Bad 1: Just Paraphrase**
```
id: authenticate_user
label: Authenticate User
description: "Authenticates the user"
```
Problem: Adds zero information. The label already says it all.

**Bad 2: Too Generic**
```
id: fetch_data
label: Fetch Data
description: "Retrieves data from the database"
```
Problem: Every query is data retrieval. Which database? What data? Why this way?

**Bad 3: Obvious from Naming**
```
id: validate_json
label: Validate JSON
description: "Validates that the input JSON is valid"
```
Problem: The function name already says "validate". The description repeats it.

### Good Node Descriptions

**Good 1: Surprising Implementation**
```
id: intent_recognition
label: Intent Recognition
description: "Calls GPT-4 via LangChain to extract structured intent and entities. Uses Pydantic for output validation — this is surprising because most similar systems use free-form JSON parsing, which caused 15% error rate before this change. The structured output guarantees downstream SQL generation always receives valid, typed fields."
code_snippet: |
  chain = prompt | llm.with_structured_output(Intent)
  return chain.invoke({"input": query})
source_location:
  file: src/services/intent.py
  line: 42
git_insight: "Structured output (Pydantic) introduced 2024-03-15 after free-form JSON parsing caused 15% error rate in prod"
```
Good because: Explains the "what" (GPT-4 call), the "why" (avoids errors), and the "alternative we rejected" (free-form JSON).

**Good 2: Technology Seam**
```
id: sql_execution
label: SQL Execution
description: "Executes generated SQL with a 30-second timeout and row limit of 10,000. Results streamed back to client via Server-Sent Events — this is why the API uses SSE instead of a standard JSON response endpoint."
code_snippet: |
  cur.execute("SET statement_timeout = '30s'")
  cur.execute(sql)
  for row in cur:
    yield row
source_location:
  file: src/db/executor.py
  line: 31
git_insight: "SSE streaming added 2024-05-02 to fix timeout on large result sets"
```
Good because: Explains the design choice (SSE streaming) and its motivation (timeout on large sets), which affects how the whole system behaves.

**Good 3: Non-Trivial Transformation**
```
id: schema_fetch
label: Schema Fetch
description: "Retrieves relevant database table schemas from PostgreSQL metadata. Only fetches tables semantically related to the detected intent — this avoids sending the entire schema to the LLM, which would exceed context limits and increase token cost. The relevance ranking uses TF-IDF matching against entity keywords."
code_snippet: |
  entities = intent.extracted_entities
  relevant_tables = semantic_match(entities, all_tables)
  return [get_schema(t) for t in relevant_tables[:5]]
source_location:
  file: src/db/schema_fetcher.py
  line: 18
git_insight: null
```
Good because: Explains what data is fetched, but more importantly, *why we filter* (context limits, cost), which shapes the entire downstream SQL generation step.

**Good 4: Known Risk**
```
id: retry_chain
label: Query Retry Chain
description: "If SQL generation fails, retries up to 3 times with exponential backoff (1s → 2s → 4s). Each retry samples a different set of few-shot examples, increasing diversity of generation attempts. Without this, production error rates spike to 8% on novel query patterns."
code_snippet: |
  for attempt in range(3):
    try:
      return generate_with_examples(intent, examples[attempt])
    except LLMError:
      wait(2 ** attempt)
source_location:
  file: src/services/sql_generator.py
  line: 108
git_insight: "Added retry chain 2024-02-20 after customer reports of query generation failures on novel intents; improved success rate to 99.2%"
```
Good because: Explains the retry logic, *why* it exists (novel patterns fail), and what changed because of it (99.2% success vs. 8% error before).

---

## Decision Tree

Use this flow when evaluating each node:

```
Does the node represent entry/exit of the flow?
├─ YES → INCLUDE (always include start/end)
└─ NO → Continue

Does the description just paraphrase the function name?
├─ YES → OMIT (or drastically improve the description)
└─ NO → Continue

Is this standard framework boilerplate?
├─ YES → OMIT (unless configured in a surprising way)
└─ NO → Continue

Does it cross a system boundary (LLM, DB, HTTP, queue, file)?
├─ YES → INCLUDE (technology seam)
└─ NO → Continue

Does the implementation surprise a smart engineer?
├─ YES → INCLUDE (surprising implementation)
└─ NO → Continue

Does data change shape in a way downstream depends on?
├─ YES → INCLUDE (non-trivial transformation)
└─ NO → Continue

Does git history show frequent changes, bugs, or constraints?
├─ YES → INCLUDE (known risk/complexity)
└─ NO → Continue

Could this node be merged into an adjacent node without losing meaning?
├─ YES → MERGE (combine with neighbor)
└─ NO → INCLUDE (standalone decision point)
```

---

## Common Pitfalls

### Pitfall 1: Over-including "obvious" nodes

**Problem:** Including every function in the call chain.

**Fix:** Ask "Would a new engineer learn something by reading this node's description that they wouldn't learn from the function name?" If no, omit.

### Pitfall 2: Over-complex descriptions

**Problem:** Trying to explain every detail of the implementation.

**Fix:** Stick to 2-4 sentences. Focus on the surprising part, the design implication, or the constraint. If you need more, it's a sign the node should be split or the description over-describes.

### Pitfall 3: Code snippets that don't reveal anything

**Problem:** Selecting code that just shows the "what" (what data structure is used, what function is called), not the "why" (why that choice, what does it enable).

**Fix:** Ask "Does this code snippet show the design decision, or just the syntax?" If just syntax, use null instead.

### Pitfall 4: Missing git insights when they're critical

**Problem:** Skipping git history for nodes with complex logic, missing the chance to explain why complexity exists.

**Fix:** For any node marked as "known risk", always run `git log`. Often the commit message explains the constraint better than code comments.

### Pitfall 5: Conflating "important to understand" with "should be a node"

**Problem:** Including a node because the step matters, even if the implementation is straightforward.

**Fix:** A node is about **understanding the implementation**, not about the step's importance. If the implementation is straightforward, it doesn't need its own node — merge it into a larger step.

---

## Final Quality Check

Before finalizing each flow's nodes, run this checklist:

- [ ] Each node's description tells me something I wouldn't learn from the function name
- [ ] Code snippets (when present) reveal design decisions, not just syntax
- [ ] Nodes at system boundaries (LLM, DB, HTTP, queue) are included
- [ ] Surprising implementations are highlighted explicitly
- [ ] Non-trivial transformations explain what data shape enables downstream code
- [ ] Git insights surface the "why" behind complex or frequently-changed code
- [ ] No two adjacent nodes can be merged without loss of meaning
- [ ] Total node count is within tier range per flow: quick-scan 4-6, deep-dive 5-8, full-report 7-10 (flag as concern if >12)

---

## Reference: Node Structure (from output-schema.md)

As a reminder, each node must contain:

```typescript
{
  id: string                           // kebab-case unique ID within flow
  label: string                        // human-readable display name
  description: string                  // 2-4 sentences per criteria above
  tech: string[]                       // technologies (only non-obvious ones)
  code_snippet: string | null          // 3-8 lines revealing design intent, or null
  source_location: SourceLocation | null  // file + line number (required if code_snippet)
  git_insight: string | null           // commit reference + insight, or null
  annotations: Record<string, string>  // reserved for future use, empty object for now
}
```

See `output-schema.md` for full schema details.
