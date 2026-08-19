# FridgePolice Design Directions

## Three possible directions

| Theme Name | Very Brief Intro | Probability |
|---|---|---:|
| **Evidence Locker** | A civic-records interface that frames each food item as accountable evidence. It makes ambiguity and resolution feel concrete rather than abstract. | 0.07 |
| **Kitchen Counter Ledger** | A warm, tactile household-bookkeeping experience inspired by handwritten receipts, pantry labels, and family noticeboards. | 0.04 |
| **Cold Case Control Room** | A dark operations centre where conflicts and expired claims arrive as active incidents requiring triage. | 0.09 |

## Chosen approach — Evidence Locker

### Design Movement

**Civic information design meets contemporary editorial dashboards.** The product treats food tracking as an accountable record rather than a cheerful grocery list, borrowing the directness of municipal forms, archival labels, and case files while retaining friendly human language.

### Core Principles

1. **State is evidence.** Every action should make the current quantity, reservation status, or correction reason explicit.
2. **Risk is visible before it becomes damage.** Reservations, stale approvals, and corrections receive clear status cues and timelines.
3. **Identity matters.** Individually logged items are displayed as distinct, label-like records even when their names match.
4. **Controls are consequential.** Actions feel deliberate, use plain labels, and supply immediate readable feedback.

### Color Philosophy

The base is warm parchment and graphite—evoking kitchen receipts and filing folders rather than sterile SaaS. A deep **tomato red** indicates a blocked or truth-mismatch state; apricot highlights reservations; preserved green signals confirmed inventory. The intent is calm scrutiny: warnings should feel clear, never alarmist.

### Layout Paradigm

An **asymmetric case-workbench**: a narrow record rail holds app identity, simulated timestamp, and system rules; a wide evidence field contains inventory records. A fixed incident desk on the right holds the active scenario controls and activity log. On small screens, the record rail becomes a top stack and the incident desk becomes a final section.

### Signature Elements

1. Small **case labels** such as `FP-PIE-025` beside every item and event.
2. **Stamped state chips** with squared edges and lightly imperfect outline texture.
3. **Quantity evidence bars** segmented into available, reserved, and removed portions.

### Interaction Philosophy

Every update writes a clear event into a visible audit trail. A request immediately transitions from available to reserved in the same state update, while expiration and correction actions explain their reason in the activity log. Critical actions are direct but disabled where the product must prevent an incorrect state.

### Animation

Use 150–220ms transform-and-opacity transitions. Items enter with a low-distance vertical rise, quantity bars resize only when state changes, and the newest audit event gets a brief red or green left-border reveal. No looping or decorative motion; respect reduced-motion preferences.

### Typography System

**DM Serif Display** carries case titles and food names to give the interface a human, editorial authority. **IBM Plex Mono** carries IDs, quantities, timestamps, and state labels. **Manrope** is the readable utility sans for controls and explanatory text. Hierarchy comes from serif scale and mono metadata contrast—not oversized, centered hero text.

### Brand Essence

**FridgePolice turns shared-fridge assumptions into defensible, current records for roommates who want fair food boundaries without the drama.**

Personality: **watchful, fair, plain-spoken**.

### Brand Voice

Headlines are concise case summaries; CTAs are specific, operational commands; microcopy explains the system rule in one plain sentence. Avoid generic invitation language.

> “The last slice cannot be promised twice.”

> “Correct the record when the fridge tells a different story.”

### Wordmark & Logo

The mark is a bold, text-free **refrigerator silhouette crossed with a checkmark/verification seal**, simplified into a square archival-stamp form. The wordmark pairs the serif “Fridge” with monospace “POLICE” in the interface rather than relying on a default font treatment.

### Signature Brand Color

**Receipt Tomato — #C64B3A.** A deep red that signals a real-world discrepancy, failed allocation, or urgent record correction while remaining warm enough for a household product.
