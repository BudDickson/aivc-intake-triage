# 05 — Model Strategy

## Principle

The prototype should demonstrate that the builder understands where AI helps and where deterministic software should remain in control.

Use AI for semantic interpretation and enrichment. Use deterministic code for validation, routing thresholds, audit logging, and fallbacks.

## Layer 1: rule-based baseline

Build this first.

Advantages:

- Fast to implement
- Deterministic
- Easy to test
- Works offline
- Demonstrates the routing logic clearly

Approach:

- Normalize input fields
- Score service-line keyword groups
- Score complexity based on company size, urgency, regulated industry, multi-service signals, and description length
- Generate rationale from matched signals
- Flag low-confidence cases

## Layer 2: optional LLM classifier

Add only after the baseline is working.

The LLM should return a strict JSON object matching `TriageDecision` or a narrower `ModelClassification` schema. Validate output before use.

Use the LLM for:

- Better semantic matching
- Enrichment summary
- Suggested discovery questions
- Detecting ambiguity and missing information

Do not use the LLM for:

- Final routing policy
- Confidence thresholds without validation
- Silent CRM writes
- Unreviewed high-risk decisions

## Confidence strategy

For the prototype, confidence can be heuristic:

- Start from the top service-line score.
- Reduce confidence when multiple service lines score similarly.
- Reduce confidence for thin descriptions.
- Reduce confidence when industry/company size/urgency are unknown.
- Increase confidence when description contains several strong signals from one service line.

Example:

```ts
confidence = topScore / maxPossibleScore;
if (secondScore >= topScore * 0.75) confidence -= 0.15;
if (descriptionQuality !== "adequate") confidence -= 0.2;
if (riskFlags.includes("multi_service_scope")) confidence -= 0.1;
```

Clamp confidence to `[0, 1]`.

## Fallback behavior

Fallback to manual review when:

- Model call fails
- Model returns invalid JSON
- Confidence is below threshold
- Risk flags require review
- Classification is unknown
- Description is too thin

## Human-in-the-loop loop

Capture reviewer corrections:

- Correct service line
- Correct complexity
- Correct route
- Reason for override

Use corrections to improve keyword rules, prompt examples, and eventually model evaluation/fine-tuning.
