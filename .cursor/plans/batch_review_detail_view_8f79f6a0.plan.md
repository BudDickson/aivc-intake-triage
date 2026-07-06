---
name: Batch Review Detail View
overview: Make each Batch Review table row clickable to open a slide-over detail panel showing the original enquiry request (all input fields) alongside the full triage decision.
todos:
  - id: drawer
    content: Create EnquiryDetailDrawer component with Original Request card + reused TriageResult, backdrop/X/Escape close
    status: completed
  - id: table-wire
    content: Wire clickable rows in EnquiryTable (selected state, onClick, keyboard activation, export EnquiryRow type)
    status: completed
  - id: verify
    content: Run build/dev server and verify row click opens detail and close works
    status: completed
isProject: false
---

# Batch Review — Row Detail View

## Goal

Let an analyst click any row in Batch Review to inspect the full original enquiry (description, industry, company size, urgency, submitted date, ID) plus the complete triage decision — not just the truncated table columns.

## Approach

Add a right-side slide-over drawer (overlay panel) that opens when a row is clicked. It reuses the existing [src/components/TriageResult.tsx](src/components/TriageResult.tsx) for the decision, and adds a new "Original Request" card at the top showing the raw submitted fields. A slide-over is preferred over a modal so the table stays visible for context, and it avoids a new route.

```mermaid
flowchart LR
    Row["Table row (click)"] --> State["selectedRow state"]
    State --> Drawer["EnquiryDetailDrawer"]
    Drawer --> Orig["Original Request card"]
    Drawer --> Result["TriageResult (reused)"]
```

## Changes

### 1. New component `src/components/EnquiryDetailDrawer.tsx`
- Props: `{ row: EnquiryRow | null; onClose: () => void }`.
- Renders nothing when `row` is null.
- Fixed overlay (`fixed inset-0`) with a semi-transparent backdrop (click to close) and a right-aligned scrollable panel (`max-w-lg`).
- Top card "Original Request" lists: `id`, `submittedAt` (formatted), full `description`, `industry`, `companySize`, `urgency`, and the expected labels (`expectedServiceLine` / `expectedComplexity`) since the synthetic rows carry them — useful for the demo.
- Below it, render `<TriageResult decision={row.decision} />`.
- Close on backdrop click, an X button, and the Escape key (via a `useEffect` keydown listener).

### 2. Update `src/components/EnquiryTable.tsx`
- Export the `EnquiryRow` interface (or move it into the drawer file and import) so the drawer can type its prop.
- Add `const [selected, setSelected] = useState<EnquiryRow | null>(null)`.
- Add `onClick={() => setSelected(row)}` and `cursor-pointer` to each `<tr>`; add a subtle affordance (e.g. keep existing `hover:bg-slate-50`).
- Render `<EnquiryDetailDrawer row={selected} onClose={() => setSelected(null)} />` after the table container.
- For accessibility, make rows keyboard-activatable (`tabIndex={0}` + `onKeyDown` for Enter/Space).

## Notes
- No changes to triage logic, schemas, or data. Purely a UI addition.
- `TriageResult` is already presentational and takes a `TriageDecision`, so it drops in directly.
- Verify with `npm run build` / dev server; no new tests needed (existing lib tests unaffected).