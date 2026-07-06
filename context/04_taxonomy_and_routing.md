# 04 — Taxonomy and Routing Policy

## Service-line taxonomy

### Strategy & Transformation

Signals:

- Growth strategy
- Operating model
- Market entry
- Transformation roadmap
- Executive alignment
- New business model

Route: Strategy Lead

### Data & AI

Signals:

- Analytics
- Forecasting
- Dashboarding
- Machine learning
- AI automation
- Data warehouse
- Reporting pipeline
- LLM or chatbot

Route: Data/AI Lead

### Technology Implementation

Signals:

- CRM implementation
- ERP implementation
- System integration
- Cloud migration
- Software delivery
- Platform modernization
- Workflow automation

Route: Delivery Lead

### Risk & Compliance

Signals:

- Audit readiness
- Regulatory requirement
- SOC 2
- HIPAA
- GDPR
- Controls
- Cybersecurity
- Risk assessment

Route: Risk Lead

### Operations Improvement

Signals:

- Process bottlenecks
- Manual workflow
- Cost reduction
- Throughput
- Back-office operations
- Supply chain
- Service delivery improvement

Route: Operations Lead

### Financial Advisory

Signals:

- M&A
- Diligence
- Valuation
- Financial model
- Pricing strategy
- Fundraising support

Route: Finance Lead

### People & Change

Signals:

- Training
- Change management
- Org design
- Workforce planning
- Adoption
- Internal communications

Route: People/Change Lead

## Complexity rubric

### Simple

A request is simple when:

- Scope is narrow and well-defined
- One service line is clearly implicated
- Client is small or mid-market
- No urgent executive escalation
- No regulated/high-risk domain
- Expected work can be handled by a standard discovery call or small engagement

Examples:

- Dashboard cleanup for a small company
- CRM workflow review
- Short process improvement assessment

### Moderate

A request is moderate when:

- Multiple stakeholders or systems are involved
- Scope requires discovery
- Company is mid-market or enterprise
- Timeline is important but not existential
- There are integration, data, or adoption concerns

Examples:

- CRM + reporting automation
- Cross-functional process redesign
- AI opportunity assessment for a business unit

### Complex

A request is complex when:

- Multiple service lines are implicated
- Company is enterprise-scale
- Urgency is high or critical
- Regulated industry or compliance risk exists
- Work involves sensitive data, legal exposure, transformation, or critical systems
- Requirements are ambiguous but stakes are high

Examples:

- Enterprise AI automation in healthcare
- Urgent risk/compliance remediation
- Multi-system ERP/CRM/data transformation

## Routing policy

1. Classify service line.
2. Estimate complexity.
3. Add risk flags.
4. Compute confidence.
5. Route automatically only when confidence is high enough and no blocking risk flags exist.

Recommended thresholds:

- Confidence `>= 0.75`: auto-route if no blocking flags
- Confidence `0.55–0.74`: route to manual review with recommendation
- Confidence `< 0.55`: manual review only

Blocking flags:

- `unclear_service_line`
- `thin_description`
- `potential_legal_or_compliance_exposure`
- `multi_service_scope` with low or moderate confidence

## Team lead routing table

| Service line | Simple | Moderate | Complex |
|---|---|---|---|
| Strategy & Transformation | Strategy Lead | Strategy Lead | Senior Strategy Partner |
| Data & AI | Data/AI Lead | Data/AI Lead | AI Solutions Partner |
| Technology Implementation | Delivery Lead | Delivery Lead | Technical Delivery Partner |
| Risk & Compliance | Risk Lead | Risk Lead | Risk & Compliance Partner |
| Operations Improvement | Operations Lead | Operations Lead | Operations Partner |
| Financial Advisory | Finance Lead | Finance Lead | Advisory Partner |
| People & Change | Change Lead | Change Lead | Transformation Partner |
| Unknown | Manual Review | Manual Review | Manual Review |
