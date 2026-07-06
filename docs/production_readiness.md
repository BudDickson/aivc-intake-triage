# Prototype to Production

I built this as a prototype. I want to be honest about that up front. It's a single Next.js app backed by a single SQLite file, and it does the interesting part, classification, routing, and a human-review gate. What follows is how I think about the gap between "this works on my machine" and "I'd support this in production for a paying client," because in a consulting setting those are two very different bars. The first is a demo, and the second is something another team inherits.

The LLM never decides where an enquiry goes. Classification advises, but `routeEnquiry` in `src/lib/route.ts` makes the actual routing call in plain, auditable code, and anything uncertain (e.g. unknown service line, blocking risk flag) is sent to a human. That is what makes the rest of this tractable. When the model is wrong, a person reviews it. I'd lead with that in any production conversation, because it means most of the residual risk lives in the boring, solvable layers i.e storage, the request path, and observability, not in the AI behaving unpredictably.

## What Breaks First

If we put real traffic on this tomorrow, here's how things fall over.

The SQLite database that the prototype lives on is purely a prototype datastore that exists to add some level of persistence and to mock up a light datastore. This would not hold nor scale under any sort of load. 

Right behind that, the migration strategy is dangerous. `migrate()` detects an old schema shape and drops the enquiry, decision, and review tables. That's fine as a one-time prototype reset, but the next engineer who copies that pattern for a real schema change wipes live client data on deploy. Production needs versioned migrations.

And when the LLM does fail, I can't see it. `chatJson` in the connector swallows every failure mode timeout, 429, malformed JSON, and "disabled" into an identical `null`. Functionally it fails safe and falls back to rules, which is good. Operationally it's blind, enrichment quality can quietly collapse and nothing tells me. In a client engagement, "we didn't notice the AI stopped working for a week" is the kind of sentence that ruins relationships.

Rounding out the application-level gaps, `POST /api/enquiries` only checks that a description exists, no length cap, no auth, no rate limiting, so there's nothing stopping duplicate or abusive submissions. API tokens sit in plaintext in `app_settings`. 


## The part that's easy to forget: I'm building something someone else will run

This is where consulting delivery changes the equation, and it's what I'd want to show I understand beyond just the code. Every technical shortcut above is also an *operational handoff* risk.

That build-to-transfer reality reframes the whole list. They're the kind of quiet problems that become liabilities when moving from prototype to production. Portability matters for the same reason: clients usually mandate their own cloud, VPC, and security baseline, so I'd want infrastructure-as-code, clean dev/staging/prod separation, and containerization so the thing is reproducible on their infrastructure, not dependent on my laptop. The README work we did is the first rung of that ladder, runbooks and a defined handover package are the rest.

The app already models `regulated_industry` and compliance risk flags, which is a hook I'd lean into rather than an afterthought. Realistically that means SSO into the client's identity provider, least-privilege access and a retention/deletion story, and the plaintext token and missing auth are the immediate things that would fail a client security review. Cost is a commercial risk too, not just an engineering one. LLM token spend is fixed-fee or budget-bound, so per-client cost attribution and token budgets are things I'd want to add visiblity into from day one.

The flip side is that this system has genuinely strong material for the two things clients care most about with AI. It already writes a defensible decision audit trail, every decision stores model version, rationale, confidence, and risk flag, which is exactly the story a regulated client needs. 


## Three Things To Do First

I'd move persistence to a real database with additive migrations, because that unblocks everything else and removes the data-loss risk. I'd add structured telemetry around the LLM so I can actually see what it's doing, because in a consulting engagement, being able to answer "how is the system behaving for your users right now" is not a nice-to-have, it's the difference between a trusted partner and a black box someone regrets buying.