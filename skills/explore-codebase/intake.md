# Intent Intake Template

This is the **first step** the skill runs before analyzing any code. Follow this dialogue template to understand the user's intent, role, and desired depth. Map responses to analysis parameters, then proceed to the main skill.

## Questions & Mapping

### 1. Role Question

**Ask:** "What brings you to this codebase? Choose one:"

- **A) New member onboarding** — I'm joining the team and need to get up to speed
- **B) Adding feature or fixing bug** — I'm working on a specific change or fix
- **C) Architecture review** — I want to understand the system's design and trade-offs
- **D) Something else** — I have a different reason

**Mapping to Analysis Emphasis:**

| Role | Emphasis | Node Selection |
|------|----------|-----------------|
| **A) New member onboarding** | **Breadth + narrative** — Show how pieces fit together; trace a primary happy-path flow in detail; highlight entry points and major modules | Include 2-3 flows; favor high-level architecture overview; trace from user input → output |
| **B) Adding feature / fixing bug** | **Depth + risk** — Deep understanding of affected code paths; show known risks, edge cases, and why bugs happened before; surface retry logic, error handling, caching decisions | Include 1-2 focused flows; deep nodes with git history; flag edge cases and recent fixes |
| **C) Architecture review** | **Structural + design** — Document module boundaries, data flow, technology choices, and trade-offs; highlight surprising or unconventional decisions; show dependency graph | Include all 4-8 modules; focus on architecture.edges; include tech seams and surprising implementations |
| **D) Something else** | **Prompt user** — "Tell me more: are you debugging, learning, integrating, or something else?" Then map to closest category above | Defer; gather more context |

**Output:** Set `role` to one of: `"onboarding"`, `"feature-or-bug"`, `"architecture-review"`, or `"custom"`

---

### 2. Focus Question

**Ask:** "What do you most want to understand? (Be as specific or general as you like)"

**Examples of responses:**
- *Specific flow:* "How does the user's question become SQL?" → Identify flow ID and name
- *General:* "Just the big picture" → Auto-detect tier (quick-scan)
- *Technical:* "How does caching work in this system?" → Search for seams; include caching nodes
- *Risk:* "What's most likely to break?" → Prioritize error handling, edge cases, known risks

**Mapping to Focus Flows & Auto-detection:**

1. **Extract explicit flow mentions** — Does the user mention a specific process? ("question to SQL", "request to response", "event to webhook")
   - Map to a flow name (user-perspective, not code-perspective)
   - Prioritize this flow in tier selection

2. **Detect tech seam interest** — Does the user mention caching, database, LLM, queue, HTTP, file I/O?
   - Tag that seam as high-priority for node inclusion
   - Mark nodes touching that seam with extra detail

3. **Map general answers to tier** — If user answers "just the big picture" or "I don't know":
   - Use tier question (below) to disambiguate
   - Suggest: "Let me show you the architecture first, then we'll trace a key flow?"

**Output:** Set `focus_flows` to list of flow IDs (e.g., `["chat-to-sql", "error-recovery"]`), and `tech_seams` to list of boundaries if mentioned (e.g., `["LLM", "PostgreSQL", "Redis"]`)

---

### 3. Depth Question

**Ask:** "How much time can you spend? Choose one:"

- **Quick Scan** (~30 seconds to 2 minutes)
  - 1 flow, big-picture view
  - 4-6 nodes per flow
  - Focus: entry point → seams → exit point
  - No git history or deep code snippets
  - Best for: "Show me how it works without overwhelming me"

- **Deep Dive** (~3 minutes)
  - 1-2 flows with medium detail
  - 6-10 nodes per flow
  - Focus: surprising implementations, edge cases, one technology seam in detail
  - Include git insights for complex/changed code
  - Best for: "I need to understand this enough to work on it safely"

- **Full Report** (~5-10 minutes)
  - 2-3 flows, comprehensive
  - 8-12 nodes per flow
  - Focus: complete architecture + multiple flows + tech seams + git history
  - All major modules represented
  - Best for: "I want to be a mini-expert on this codebase"

**Output:** Set `tier` to one of: `"quick-scan"`, `"deep-dive"`, or `"full-report"`

---

## Output: What to Set

After dialogue, populate these fields in the skill context before proceeding to Step 2 (Orient):

```json
{
  "tier": "quick-scan" | "deep-dive" | "full-report",
  "user_intent": "User's stated purpose in their own words (e.g., 'understand how caching works')",
  "role": "onboarding" | "feature-or-bug" | "architecture-review" | "custom",
  "focus_flows": ["flow-id-1", "flow-id-2"],
  "tech_seams": ["LLM", "PostgreSQL", "Redis"]  // or [] if not mentioned
}
```

These values guide Step 5 (Identify Core Flows) and Step 6 (Trace Each Flow) to prioritize which nodes to include and how much detail to provide.

---

## Intake Dialogue Script (Example)

**You:** "What brings you to this codebase? Choose one:

- **A)** New member onboarding
- **B)** Adding feature or fixing bug
- **C)** Architecture review
- **D)** Something else"

**User:** "B, I'm fixing a bug where queries timeout sometimes."

**You:** "Got it. Now, what specifically about timeout handling do you want to understand? For example, are you trying to understand where the timeout is set, how the system retries on failure, or how to add a better error message?"

**User:** "I want to trace the whole thing — from the user's query coming in to when we tell them it timed out."

**You:** "Perfect. One last question: how deep should I go? I can give you a quick overview (~2 min), medium detail where I explain edge cases (~3 min), or a full picture with git history (~10 min). Which works for you?"

**User:** "Deep dive, maybe 3 minutes."

**You:** *(Sets `tier: "deep-dive"`, `user_intent: "understand timeout handling from query to error response"`, `role: "feature-or-bug"`, `focus_flows: ["request-to-error-response"]`, `tech_seams: ["database", "error-handling"]`)*

"Perfect. Let me analyze the codebase and show you the timeout flow..."

---

## Tips for Running This Intake

1. **Ask, don't tell** — Present options; let the user pick. This anchors their expectations on time and depth.
2. **Validate answers** — If unclear, ask a follow-up. "When you say 'how it works,' do you mean the architecture or a specific flow?"
3. **Set expectations** — Tell user the tier's time commitment upfront.
4. **Capture the user's words** — `user_intent` should be their phrasing, not yours. This grounds the report in their question.
5. **Default to breadth** — If the user is unsure, ask a few more questions or default to a "quick-scan" with the option to dive deeper.
