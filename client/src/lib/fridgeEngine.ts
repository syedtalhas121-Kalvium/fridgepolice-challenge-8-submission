/**
 * Evidence Locker style: FridgePolice models food as accountable records,
 * preserving quantity invariants and a concise auditable history.
 */
export type ItemStatus = "active" | "missing" | "disposed";
export type RequestStatus = "pending" | "approved" | "consumed" | "expired" | "declined";

export type FoodItem = {
  id: string;
  caseId: string;
  name: string;
  owner: string;
  unit: string;
  cost: number;
  availablePct: number;
  reservedPct: number;
  consumedPct: number;
  disposedPct: number;
  status: ItemStatus;
};

export type PortionRequest = {
  id: string;
  itemId: string;
  requester: string;
  amountPct: number;
  status: RequestStatus;
  createdAt: string;
  approvedAt?: string;
  expiresAt?: string;
};

export type LedgerEntry = {
  id: string;
  itemId: string;
  diner: string;
  amount: number;
  note: string;
};

export type Activity = {
  id: string;
  tone: "good" | "warn" | "neutral";
  message: string;
  at: string;
};

export type FridgeState = {
  items: FoodItem[];
  requests: PortionRequest[];
  ledger: LedgerEntry[];
  activity: Activity[];
  sequence: number;
};

const now = () => new Date().toISOString();

const addActivity = (
  state: FridgeState,
  tone: Activity["tone"],
  message: string,
): FridgeState => {
  const nextSequence = state.sequence + 1;
  return {
    ...state,
    sequence: nextSequence,
    activity: [
      { id: `EV-${String(nextSequence).padStart(3, "0")}`, tone, message, at: now() },
      ...state.activity,
    ],
  };
};

const withItem = (state: FridgeState, item: FoodItem): FridgeState => ({
  ...state,
  items: state.items.map((candidate) => (candidate.id === item.id ? item : candidate)),
});

export const itemTotal = (item: FoodItem) =>
  item.availablePct + item.reservedPct + item.consumedPct + item.disposedPct;

export const makeInitialState = (): FridgeState => ({
  items: [
    {
      id: "pizza-alex-001",
      caseId: "FP-PIZ-025",
      name: "Friday pizza",
      owner: "Alex",
      unit: "tray",
      cost: 18,
      availablePct: 25,
      reservedPct: 0,
      consumedPct: 75,
      disposedPct: 0,
      status: "active",
    },
    {
      id: "pasta-alex-003",
      caseId: "FP-PAS-117",
      name: "Leftover pasta",
      owner: "Alex",
      unit: "container",
      cost: 12,
      availablePct: 50,
      reservedPct: 50,
      consumedPct: 0,
      disposedPct: 0,
      status: "active",
    },
    {
      id: "ketchup-alex-841",
      caseId: "FP-KET-841",
      name: "Ketchup",
      owner: "Alex",
      unit: "bottle",
      cost: 4.5,
      availablePct: 100,
      reservedPct: 0,
      consumedPct: 0,
      disposedPct: 0,
      status: "active",
    },
    {
      id: "ketchup-casey-842",
      caseId: "FP-KET-842",
      name: "Ketchup",
      owner: "Casey",
      unit: "bottle",
      cost: 4.5,
      availablePct: 100,
      reservedPct: 0,
      consumedPct: 0,
      disposedPct: 0,
      status: "active",
    },
    {
      id: "juice-alex-090",
      caseId: "FP-JUI-090",
      name: "Orange juice",
      owner: "Alex",
      unit: "carton",
      cost: 6,
      availablePct: 100,
      reservedPct: 0,
      consumedPct: 0,
      disposedPct: 0,
      status: "active",
    },
  ],
  requests: [
    {
      id: "REQ-PASTA-OLD",
      itemId: "pasta-alex-003",
      requester: "Jordan",
      amountPct: 50,
      status: "approved",
      createdAt: "2026-08-14T18:30:00.000Z",
      approvedAt: "2026-08-14T18:34:00.000Z",
      expiresAt: "2026-08-16T18:34:00.000Z",
    },
  ],
  ledger: [],
  activity: [
    {
      id: "EV-000",
      tone: "neutral",
      message: "Case file opened. Inventory represents the recorded fridge state.",
      at: "2026-08-19T12:00:00.000Z",
    },
  ],
  sequence: 0,
});

export const reservePortion = (
  state: FridgeState,
  itemId: string,
  requester: string,
  amountPct: number,
): FridgeState => {
  const item = state.items.find((candidate) => candidate.id === itemId);
  if (!item || item.status !== "active") {
    return addActivity(state, "warn", `${requester}'s request was blocked: this record is not available.`);
  }
  if (amountPct <= 0 || item.availablePct < amountPct) {
    return addActivity(
      state,
      "warn",
      `${requester}'s request was blocked: only ${item.availablePct}% of ${item.caseId} is available.`,
    );
  }

  const requestNumber = state.sequence + 1;
  const nextItem = {
    ...item,
    availablePct: item.availablePct - amountPct,
    reservedPct: item.reservedPct + amountPct,
  };
  const reserved = withItem(state, nextItem);
  const nextState = {
    ...reserved,
    requests: [
      ...reserved.requests,
      {
        id: `REQ-${String(requestNumber).padStart(3, "0")}`,
        itemId,
        requester,
        amountPct,
        status: "pending" as const,
        createdAt: now(),
      },
    ],
  };
  return addActivity(
    nextState,
    "good",
    `${requester} reserved ${amountPct}% of ${item.caseId}; the same portion is now unavailable to others.`,
  );
};

export const approveRequest = (state: FridgeState, requestId: string): FridgeState => {
  const request = state.requests.find((candidate) => candidate.id === requestId);
  if (!request || request.status !== "pending") {
    return addActivity(state, "warn", "Approval was ignored because the request is no longer pending.");
  }
  const item = state.items.find((candidate) => candidate.id === request.itemId);
  if (!item || item.status !== "active") {
    return addActivity(state, "warn", "Approval was blocked because the food record is no longer active.");
  }
  const approvedAt = now();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const next = {
    ...state,
    requests: state.requests.map((candidate) =>
      candidate.id === requestId ? { ...candidate, status: "approved" as const, approvedAt, expiresAt } : candidate,
    ),
  };
  return addActivity(next, "good", `${request.requester}'s ${request.amountPct}% portion was approved and expires in 48 hours.`);
};

export const consumeRequest = (state: FridgeState, requestId: string): FridgeState => {
  const request = state.requests.find((candidate) => candidate.id === requestId);
  if (!request || request.status !== "approved") {
    return addActivity(state, "warn", "Consumption was ignored: only an approved portion can be consumed.");
  }
  const item = state.items.find((candidate) => candidate.id === request.itemId);
  if (!item || item.reservedPct < request.amountPct) {
    return addActivity(state, "warn", "Consumption was blocked because the reserved quantity is no longer valid.");
  }
  const consumedItem = {
    ...item,
    reservedPct: item.reservedPct - request.amountPct,
    consumedPct: item.consumedPct + request.amountPct,
  };
  const updated = withItem(state, consumedItem);
  const next = {
    ...updated,
    requests: updated.requests.map((candidate) =>
      candidate.id === requestId ? { ...candidate, status: "consumed" as const } : candidate,
    ),
    ledger: [
      ...updated.ledger,
      {
        id: `LED-${String(updated.sequence + 1).padStart(3, "0")}`,
        itemId: item.id,
        diner: request.requester,
        amount: Number(((item.cost * request.amountPct) / 100).toFixed(2)),
        note: `${request.amountPct}% actually consumed`,
      },
    ],
  };
  return addActivity(next, "good", `${request.requester} confirmed consumption; the cost ledger was updated from actual use.`);
};

export const expireAndDiscard = (state: FridgeState, itemId: string, reason: string): FridgeState => {
  const item = state.items.find((candidate) => candidate.id === itemId);
  if (!item || item.status === "disposed") {
    return addActivity(state, "warn", "Spoilage resolution was ignored because this record has already been closed.");
  }
  const expiredRequestIds = new Set(
    state.requests
      .filter((request) => request.itemId === itemId && (request.status === "pending" || request.status === "approved"))
      .map((request) => request.id),
  );
  const disposedItem = {
    ...item,
    availablePct: 0,
    reservedPct: 0,
    disposedPct: item.disposedPct + item.availablePct + item.reservedPct,
    status: "disposed" as const,
  };
  const updated = withItem(state, disposedItem);
  const next = {
    ...updated,
    requests: updated.requests.map((request) =>
      expiredRequestIds.has(request.id) ? { ...request, status: "expired" as const } : request,
    ),
  };
  return addActivity(
    next,
    "warn",
    `${item.caseId} was discarded (${reason}). ${expiredRequestIds.size} outstanding claim(s) expired with no charge.`,
  );
};

export const recordDirectUse = (state: FridgeState, itemId: string, diner: string, amountPct: number): FridgeState => {
  const item = state.items.find((candidate) => candidate.id === itemId);
  if (!item || item.status !== "active" || item.availablePct < amountPct) {
    return addActivity(state, "warn", "Direct use was blocked because the selected physical item is not available in that amount.");
  }
  const nextItem = {
    ...item,
    availablePct: item.availablePct - amountPct,
    consumedPct: item.consumedPct + amountPct,
  };
  const updated = withItem(state, nextItem);
  const next = {
    ...updated,
    ledger: [
      ...updated.ledger,
      {
        id: `LED-${String(updated.sequence + 1).padStart(3, "0")}`,
        itemId,
        diner,
        amount: Number(((item.cost * amountPct) / 100).toFixed(2)),
        note: `${item.caseId} direct-use record`,
      },
    ],
  };
  return addActivity(next, "good", `${diner} recorded ${amountPct}% use from the specific item ${item.caseId}.`);
};

export const reconcileInventory = (
  state: FridgeState,
  itemId: string,
  observedPct: number,
  reason: string,
): FridgeState => {
  const item = state.items.find((candidate) => candidate.id === itemId);
  if (!item || observedPct < 0 || observedPct > 100) {
    return addActivity(state, "warn", "Reality correction was rejected: the observed amount is invalid.");
  }
  if (observedPct < item.reservedPct) {
    return addActivity(
      state,
      "warn",
      `Reality correction needs review: ${item.reservedPct}% is already reserved and cannot be silently removed.`,
    );
  }
  const recordedPct = item.availablePct + item.reservedPct;
  const correctedItem = {
    ...item,
    availablePct: observedPct - item.reservedPct,
    disposedPct: item.disposedPct + Math.max(0, recordedPct - observedPct),
    status: observedPct === 0 ? ("missing" as const) : ("active" as const),
  };
  const updated = withItem(state, correctedItem);
  return addActivity(
    updated,
    observedPct === 0 ? "warn" : "neutral",
    `${item.caseId} reconciled from ${recordedPct}% recorded to ${observedPct}% observed (${reason}).`,
  );
};
