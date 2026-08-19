# FridgePolice — Implementation Notes

## What the prototype does

FridgePolice is a small, client-side roommate food tracker. It represents each physical food item as an individual record with a stable case ID, tracks available, reserved, consumed, and disposed quantities, and writes every state transition into an in-app audit trail. The app deliberately prioritizes correctness and explainability over authentication, payments, or persistence.

## The four required failure scenarios

| Scenario | Implementation | Why the state remains correct |
|---|---|---|
| **1. Concurrency collision** | `reservePortion` uses the latest state and moves a requested amount from `availablePct` to `reservedPct` in the same transition. The collision panel can simulate Jordan and Casey requesting the last 25% pizza portion. | Once the first request reserves the 25%, the second request sees 0% available and is blocked. The food is never double-promised. |
| **2. Spoilage ghost** | Approved claims have an expiry window. The stale-pasta demo uses `expireAndDiscard`, which expires outstanding claims, disposes the item, and creates no cost entry. | Stale requests do not remain active indefinitely, and a requester only appears in the cost ledger after confirmed consumption. |
| **3. Identical item bug** | Every food entry has a distinct immutable `id` and human-visible `caseId`, even when names and packaging are identical. | Direct-use actions target a specific record, so using Alex’s ketchup cannot change Casey’s ketchup. |
| **4. Phantom eater** | `reconcileInventory` lets a roommate correct recorded inventory to an observed physical amount, including zero. | The app updates the record, preserves the 100% quantity accounting invariant, and records the discrepancy with a reason. |

## Key engineering decisions

The UI is intentionally a static React prototype with in-memory state, which is permitted by the assignment. The state engine is isolated in `client/src/lib/fridgeEngine.ts` so its rules can be reviewed and tested without relying on UI behavior. The quantities form a conservation rule:

> `availablePct + reservedPct + consumedPct + disposedPct = 100`

This makes double-allocation and unexplained inventory changes detectable. Reservations happen **before** approval, because a pending request must still protect the portion from a concurrent requester. Approvals expire after 48 hours in the generic flow. The pasta scenario demonstrates the stricter real-world result when a stale approved portion is spoiled: it is expired and disposed, never billed.

## Assumptions

The prototype treats quantities as percentages of an individual item. A real multi-user version would move the same transitions to a database transaction with row-level locking or optimistic version checks, retain immutable audit events, and run scheduled expiry jobs. This prototype models the policy clearly without adding those production dependencies.

## How to run and test

Run `pnpm dev` from the project root to start the interface. Run `pnpm exec vitest run` to execute the five state-engine tests covering the required scenarios and the quantity invariant.
