# 00 — Project Brief

## Challenge

A professional services firm receives roughly 40–60 inbound enquiries per week through a web form. Each enquiry includes:

- Short free-text description of the client need
- Industry
- Company size
- Urgency

Today, a junior analyst manually reads each submission, tags it by service line, estimates complexity, and routes it to the correct team lead. This takes about 8 hours per week and introduces avoidable errors.

## Prototype goal

Build a small web application that demonstrates the core intake triage workflow:

1. Accept or load inbound enquiries.
2. Classify each enquiry into a service line.
3. Estimate complexity: `simple`, `moderate`, or `complex`.
4. Enrich the record with useful structured metadata.
5. Route it to the appropriate team lead or manual review queue.
6. Show enough rationale and confidence for a human reviewer to trust or override the result.

## What matters most

Depth over breadth. The prototype should be small but thoughtful. It should make clear:

- What the system predicts
- Why it made the prediction
- How confidence is determined
- When the system refuses to auto-route
- How errors would be monitored and corrected in production

## Non-goals for the prototype

Do not spend time on production-grade authentication, billing, CRM integration, or complex admin roles. These can be described in the architecture, but the prototype should focus on core classification and routing logic.

## Success criteria

A reviewer should be able to:

- Enter a new enquiry and see a triage decision
- Inspect predicted service line, complexity, enrichment fields, route, confidence, and rationale
- See low-confidence cases routed to manual review
- Run the classifier against synthetic examples
- Understand how the app would become production-ready
