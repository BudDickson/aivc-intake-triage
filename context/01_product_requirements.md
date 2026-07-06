# 01 — Product Requirements

## Primary user

A junior analyst, operations lead, or team lead at a professional services firm who needs to review and route inbound client enquiries.

## Core user stories

### Submit enquiry

As an analyst, I can enter an enquiry containing description, industry, company size, and urgency so that the system can classify and route it.

Acceptance criteria:

- The form captures required fields.
- Empty or extremely short descriptions are flagged.
- Urgency is normalized into a controlled value.
- Company size can be captured as a range or free-text value and normalized.

### View triage result

As an analyst, I can see the predicted service line, complexity, confidence, rationale, and recommended route.

Acceptance criteria:

- The result includes `service_line`, `complexity`, `team_lead`, `confidence`, `rationale`, and `risk_flags`.
- The UI separates model output from deterministic routing output.
- The system explains why a case was routed to manual review.

### Review low-confidence cases

As an analyst, I can identify cases that require human review.

Acceptance criteria:

- Low-confidence cases are clearly labeled.
- Cases with conflicting signals are sent to manual review.
- Cases involving unclear scope, regulated industries, legal exposure, or urgent executive escalations can be flagged.

### Evaluate synthetic data

As a builder or interviewer, I can run the classifier over synthetic examples and inspect accuracy-like metrics.

Acceptance criteria:

- The app includes a small synthetic labeled dataset.
- It reports service-line agreement, complexity agreement, and manual-review rate.
- It shows mismatches for discussion.

## MVP screens

1. **Intake Form**
   - Description
   - Industry
   - Company size
   - Urgency
   - Submit button

2. **Triage Result**
   - Predicted service line
   - Complexity
   - Recommended team lead
   - Confidence
   - Rationale
   - Enrichment fields
   - Risk/manual review flags

3. **Inbox / Batch Review**
   - Table of synthetic enquiries
   - Status: auto-routed or manual review
   - Filters by service line, complexity, urgency, confidence

4. **Evaluation**
   - Summary metrics
   - Confusion table or mismatch list
   - Notes on failure modes

## Product principles

- Make uncertainty visible.
- Prefer safe manual review over false confidence.
- Keep routing policy deterministic and auditable.
- Treat the model as an advisor, not the sole source of truth.
- Capture enough metadata to improve the system later.
