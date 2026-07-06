import { CodeRef, DocSection } from "./DocPrimitives";

export function ProductionReadinessSection() {
  return (
    <DocSection id="production-readiness" title="Prototype to Production">
      <p>
        I built this as a prototype, and I want to be honest about that up front.
        It&apos;s a single Next.js app backed by a single SQLite file, and it does
        the interesting part — classification, routing, and a human-review gate.
        What follows is how I think about the gap between &ldquo;this works on my
        machine&rdquo; and &ldquo;I&apos;d support this in production for a paying
        client,&rdquo; because in a consulting setting those are two very different
        bars. The first is a demo; the second is something another team inherits.
      </p>
      <p>
        The LLM never decides where an enquiry goes. Classification advises, but{" "}
        <CodeRef>routeEnquiry</CodeRef> in <CodeRef>src/lib/route.ts</CodeRef>{" "}
        makes the actual routing call in plain, auditable code, and anything
        uncertain (e.g. unknown service line, blocking risk flag) is sent to a
        human. That is what makes the rest of this tractable: when the model is
        wrong, a person reviews it. I&apos;d lead with that in any production
        conversation, because it means most of the residual risk lives in the
        boring, solvable layers — storage, the request path, and observability —
        not in the AI behaving unpredictably.
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        What Breaks First
      </p>
      <p>
        If we put real traffic on this tomorrow, here&apos;s how things fall over.
      </p>
      <p>
        The SQLite database the prototype lives on is purely a prototype datastore
        that exists to add a level of persistence and mock up a light datastore.
        It would not hold nor scale under any real load. The fix is a networked
        database (e.g. Postgres) behind the existing repository interface.
      </p>
      <p>
        Right behind that, the migration strategy is dangerous.{" "}
        <CodeRef>migrate()</CodeRef> detects an old schema shape and drops the
        enquiry, decision, and review tables. That&apos;s fine as a one-time
        prototype reset, but the next engineer who copies that pattern for a real
        schema change wipes live client data on deploy. Production needs
        versioned, additive migrations.
      </p>
      <p>
        And when the LLM does fail, I can&apos;t see it. <CodeRef>chatJson</CodeRef>{" "}
        in the connector swallows every failure mode — timeout, 429, malformed
        JSON, and &ldquo;disabled&rdquo; — into an identical <CodeRef>null</CodeRef>.
        Functionally it fails safe and falls back to rules, which is good.
        Operationally it&apos;s blind: enrichment quality can quietly collapse and
        nothing tells me. In a client engagement, &ldquo;we didn&apos;t notice the
        AI stopped working for a week&rdquo; is the kind of sentence that ruins
        relationships.
      </p>
      <p>
        Rounding out the application-level gaps,{" "}
        <CodeRef>POST /api/enquiries</CodeRef> only checks that a description
        exists — no length cap, no auth, no rate limiting — so there&apos;s
        nothing stopping duplicate or abusive submissions. API tokens sit in
        plaintext in <CodeRef>app_settings</CodeRef>.
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Building Something Someone Else Will Run
      </p>
      <p>
        This is where consulting delivery changes the equation, and it&apos;s what
        I&apos;d want to show I understand beyond just the code. Every technical
        shortcut above is also an <em>operational handoff</em> risk.
      </p>
      <p>
        That build-to-transfer reality reframes the whole list — these are the
        kind of quiet problems that become liabilities when moving from prototype
        to production. Portability matters for the same reason: clients usually
        mandate their own cloud, VPC, and security baseline, so I&apos;d want
        infrastructure-as-code, clean dev/staging/prod separation, and
        containerization so the thing is reproducible on their infrastructure, not
        dependent on my laptop. The README is the first rung of that ladder;
        runbooks and a defined handover package are the rest.
      </p>
      <p>
        The app already models <CodeRef>regulated_industry</CodeRef> and
        compliance risk flags, which is a hook I&apos;d lean into rather than treat
        as an afterthought. Realistically that means SSO into the client&apos;s
        identity provider, least-privilege access, and a retention/deletion story
        — and the plaintext token and missing auth are the immediate things that
        would fail a client security review. Cost is a commercial risk too, not
        just an engineering one: LLM token spend on a fixed-fee or budget-bound
        engagement means per-client cost attribution and token budgets are things
        I&apos;d want visibility into from day one.
      </p>
      <p>
        The flip side is that this system has genuinely strong material for the two
        things clients care most about with AI. It already writes a defensible
        decision audit trail — every decision stores model version, rationale,
        confidence, and risk flags — which is exactly the story a regulated client
        needs.
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Three Things To Do First
      </p>
      <p>
        I&apos;d move persistence to a real database with additive migrations,
        because that unblocks everything else and removes the data-loss risk.
        I&apos;d take the LLM call off the submit path so intake stays fast and
        reliable regardless of model latency. And I&apos;d add structured telemetry
        around the LLM so I can actually see what it&apos;s doing — because in a
        consulting engagement, being able to answer &ldquo;how is the system
        behaving for your users right now&rdquo; is not a nice-to-have; it&apos;s
        the difference between a trusted partner and a black box someone regrets
        buying.
      </p>
    </DocSection>
  );
}
