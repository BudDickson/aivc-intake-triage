# 06 — Evaluation Plan

## Evaluation goals

The prototype should show how the triage logic performs on synthetic data and where it fails.

Primary metrics:

- Service-line agreement against synthetic labels
- Complexity agreement against synthetic labels
- Manual-review rate
- High-confidence error count
- Low-confidence capture rate

## Minimum synthetic dataset

Create 20–40 synthetic examples across:

- Every service line
- Every complexity level
- Several industries
- Small, mid-market, and enterprise clients
- Low, normal, high, and critical urgency
- Ambiguous multi-service examples
- Thin/vague descriptions

## Useful test cases

1. Clear Data & AI request, small company, normal urgency → simple, auto-route
2. Enterprise healthcare AI automation, high urgency → complex, likely manual review or senior AI partner
3. Vague description: “Need help with systems” → unknown/manual review
4. CRM implementation request → Technology Implementation
5. SOC 2 readiness → Risk & Compliance
6. M&A diligence → Financial Advisory
7. Training and adoption issue → People & Change
8. Process bottleneck in operations → Operations Improvement
9. Multi-service transformation with data, process, and change → complex/manual review
10. Urgent regulated compliance issue → complex/manual review

## Reporting view

The app should show:

- Total evaluated examples
- Correct service-line predictions
- Correct complexity predictions
- Manual-review percentage
- List of mismatches with rationale

## Discussion points for interview

Be ready to explain:

- Why false confident routing is worse than manual review
- Why manual-review rate is not inherently bad early on
- How corrected labels become an evaluation set
- How to decide whether an LLM improves over deterministic rules
- How to prevent prompt changes from silently degrading performance
