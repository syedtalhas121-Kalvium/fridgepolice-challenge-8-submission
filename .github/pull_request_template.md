## FridgePolice Challenge #8

### What this pull request delivers

This pull request introduces a working FridgePolice prototype and its supporting engineering documentation.

### Required scenarios covered

- [x] Concurrent final-portion requests cannot both reserve the same food.
- [x] Spoiled food expires outstanding approvals and avoids incorrect charges.
- [x] Identical food names remain distinct through immutable item IDs.
- [x] A physical inventory mismatch can correct the recorded state.

### Verification

- [x] `pnpm exec vitest run`
- [x] Browser demo of all four scenarios

### Notes

See `Changes.md` for the state model, assumptions, and implementation reasoning.
