# 07 — Production Risks

## What would break first

### 1. Ambiguous inputs

Clients may describe symptoms rather than the actual service need. Example: “We are drowning in spreadsheets” could imply operations, data, technology, or transformation.

Mitigation:

- Ask for missing information
- Route ambiguous cases to manual review
- Capture reviewer corrections

### 2. Taxonomy drift

Service lines and team ownership will change over time. If routing logic is hardcoded without versioning, decisions become stale.

Mitigation:

- Version the taxonomy
- Add admin-editable routing rules later
- Log taxonomy and model version with every decision

### 3. Overconfident model output

An LLM may produce persuasive rationales even when wrong.

Mitigation:

- Validate structured output
- Use deterministic confidence gates
- Compare LLM output with rule-based signals
- Send conflicts to review

### 4. Integration failures

CRM/ticketing writes may fail, duplicate, or create inconsistent records.

Mitigation:

- Use idempotency keys
- Store source-of-truth decision before integration write
- Retry safely
- Log failures and expose queue health

### 5. Poor feedback loop

If human overrides are not captured, the system cannot improve.

Mitigation:

- Make correction workflow part of MVP production design
- Track override reasons
- Build an evaluation set from reviewed cases

## What to monitor

Operational metrics:

- Intake volume
- Classification latency
- Model/API error rate
- CRM write success/failure rate
- Manual-review backlog

Quality metrics:

- Manual-review rate
- Human override rate
- High-confidence override rate
- Service-line distribution drift
- Complexity distribution drift
- Unknown/ambiguous rate

Business metrics:

- Time saved per week
- Median time to route
- SLA adherence for urgent enquiries
- Team-lead acceptance/reassignment rate

## Fallback when model gets it wrong

- Every decision should be auditable.
- Humans can override service line, complexity, and route.
- High-confidence overrides are reviewed weekly.
- Low-confidence cases never silently auto-route.
- If the model provider fails, use the deterministic classifier and manual-review gate.
