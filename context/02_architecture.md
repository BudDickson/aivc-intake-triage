# 02 — Architecture

## MVP architecture

```mermaid
flowchart LR
    A[Web Intake Form / Synthetic CSV] --> B[Validation + Normalization]
    B --> C[Classification Engine]
    C --> D[Complexity Estimator]
    D --> E[Enrichment Builder]
    E --> F[Routing Policy]
    F --> G{Confidence / Risk Gate}
    G -->|High confidence| H[Team Lead Queue]
    G -->|Low confidence or risky| I[Manual Review Queue]
    F --> J[Audit Log]
    G --> J
```

## Components

### 1. Intake UI

Small form and batch table. The UI should make it easy to test individual enquiries and compare synthetic examples.

### 2. Validation and normalization

Normalize inconsistent inputs before classification:

- Urgency: `low`, `normal`, `high`, `critical`
- Company size: `small`, `mid_market`, `enterprise`, `unknown`
- Industry: normalize common variants, but preserve original text
- Description quality: detect too-short or vague submissions

### 3. Classification engine

Use a layered strategy:

1. Deterministic keyword/rule baseline
2. Optional LLM structured classifier
3. Confidence and consistency checker
4. Manual review fallback

The routing policy should not be hidden inside an LLM prompt. Keep routing rules explicit and testable.

### 4. Enrichment builder

Add structured fields useful for review:

- Extracted need summary
- Key signals matched
- Potential risks
- Missing information
- Recommended next action
- Suggested discovery questions

### 5. Routing policy

Map service line and complexity to a team lead or queue. For example:

- Strategy & Transformation → Strategy Lead
- Data & AI → Data/AI Lead
- Technology Implementation → Delivery Lead
- Risk & Compliance → Risk Lead
- Operations Improvement → Operations Lead
- Ambiguous / low confidence → Manual Review

### 6. Audit and observability

From day one, capture:

- Input fields
- Normalized fields
- Model/rule version
- Predicted labels
- Confidence score
- Risk flags
- Route selected
- Manual override, if any
- Latency
- Failure reason

## Production architecture extension

```mermaid
flowchart TD
    Web[Website Form] --> API[Intake API]
    API --> Queue[Durable Queue]
    Queue --> Worker[Triage Worker]
    Worker --> Model[Model Provider / LLM Gateway]
    Worker --> Rules[Routing Rules Service]
    Worker --> DB[(Case DB)]
    Worker --> CRM[CRM / Ticketing]
    Worker --> Metrics[Metrics + Tracing]
    CRM --> Review[Human Review UI]
    Review --> Feedback[Corrections + Labels]
    Feedback --> Eval[Evaluation Dataset]
    Eval --> Worker
```

## Integration points

- Web form / marketing site
- CRM such as Salesforce or HubSpot
- Ticketing/case system
- Slack/Teams notification for urgent cases
- Analytics/BI dashboard
- Human review and correction workflow

## Model/API choices

For a 2–3 hour prototype:

- Start with TypeScript rules and schema validation.
- Add an LLM provider interface only if time permits.
- Use JSON-schema-style structured outputs if using an LLM.
- Keep a rule-based fallback so the app still works offline or if the model fails.

For production:

- Use a hosted LLM with structured outputs for classification and enrichment.
- Maintain a versioned prompt and taxonomy.
- Add evaluation gates before prompt/model changes ship.
- Consider fine-tuning only after enough corrected examples exist.
