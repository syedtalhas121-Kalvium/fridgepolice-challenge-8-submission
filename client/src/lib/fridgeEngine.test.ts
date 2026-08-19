/** Evidence Locker style: these tests protect FridgePolice's quantity and identity rules. */
import { describe, expect, it } from "vitest";
import {
  expireAndDiscard,
  itemTotal,
  makeInitialState,
  reconcileInventory,
  recordDirectUse,
  reservePortion,
} from "./fridgeEngine";

describe("FridgePolice state rules", () => {
  it("reserves the final pizza portion for only the first roommate", () => {
    const initial = makeInitialState();
    const jordan = reservePortion(initial, "pizza-alex-001", "Jordan", 25);
    const casey = reservePortion(jordan, "pizza-alex-001", "Casey", 25);

    expect(casey.items.find((item) => item.id === "pizza-alex-001")?.availablePct).toBe(0);
    expect(casey.requests.filter((request) => request.itemId === "pizza-alex-001")).toHaveLength(1);
    expect(casey.activity[0].message).toContain("blocked");
  });

  it("expires a stale approval and discards spoiled food without charging the requester", () => {
    const next = expireAndDiscard(makeInitialState(), "pasta-alex-003", "spoiled after three days");
    const pasta = next.items.find((item) => item.id === "pasta-alex-003");

    expect(pasta?.status).toBe("disposed");
    expect(pasta?.reservedPct).toBe(0);
    expect(next.requests.find((request) => request.id === "REQ-PASTA-OLD")?.status).toBe("expired");
    expect(next.ledger).toHaveLength(0);
  });

  it("records use against one physical ketchup item without changing its identical neighbour", () => {
    const next = recordDirectUse(makeInitialState(), "ketchup-alex-841", "Jordan", 25);
    const alexBottle = next.items.find((item) => item.id === "ketchup-alex-841");
    const caseyBottle = next.items.find((item) => item.id === "ketchup-casey-842");

    expect(alexBottle?.availablePct).toBe(75);
    expect(caseyBottle?.availablePct).toBe(100);
    expect(alexBottle?.caseId).not.toBe(caseyBottle?.caseId);
  });

  it("allows a missing orange juice carton to correct the digital record", () => {
    const next = reconcileInventory(makeInitialState(), "juice-alex-090", 0, "carton was gone from the fridge");
    const juice = next.items.find((item) => item.id === "juice-alex-090");

    expect(juice?.status).toBe("missing");
    expect(juice?.availablePct).toBe(0);
    expect(next.activity[0].message).toContain("0% observed");
  });

  it("keeps every food item at a conserved 100 percent", () => {
    const next = reconcileInventory(makeInitialState(), "juice-alex-090", 0, "gone");
    expect(next.items.every((item) => itemTotal(item) === 100)).toBe(true);
  });
});
