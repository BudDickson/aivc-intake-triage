# Cursor Rules — AIVC Intake Triage Agent

## Project objective

Build a small web application prototype that demonstrates automated intake triage for professional services enquiries. Prioritize clear core logic over breadth.

## Engineering principles

- Keep classification, complexity estimation, enrichment, and routing as separate modules.
- Make routing deterministic and auditable.
- Use typed schemas for all classifier inputs and outputs.
- Never let raw LLM text directly control routing.
- Validate all model outputs before use.
- Include a deterministic fallback path.
- Prefer manual review over overconfident misrouting.
- Store or display rationale, confidence, matched signals, and risk flags.
- Add tests for routing policy and edge cases.

## UX principles

- Show uncertainty clearly.
- Explain why the system made a decision.
- Make manual-review cases easy to identify.
- Keep the UI simple: form, result card, batch review table, evaluation view.

## Code organization recommendation

```text
src/
  app/
    page.tsx
    evaluation/page.tsx
  components/
    IntakeForm.tsx
    TriageResult.tsx
    EnquiryTable.tsx
    EvaluationSummary.tsx
  lib/
    normalize.ts
    classify.ts
    complexity.ts
    enrich.ts
    route.ts
    evaluate.ts
    schemas.ts
  data/
    syntheticEnquiries.ts
  tests/
    classify.test.ts
    route.test.ts
    evaluate.test.ts
```

## Definition of done

- A user can submit an enquiry and receive a triage decision.
- Synthetic examples can be batch-classified.
- Low-confidence or risky examples route to manual review.
- The app shows predicted service line, complexity, route, confidence, rationale, risk flags, and enrichment.
- Tests cover clear cases, ambiguous cases, and high-risk cases.
- Architecture and production-risk writeups are included.
