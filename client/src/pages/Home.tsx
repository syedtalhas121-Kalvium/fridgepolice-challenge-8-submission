/**
 * Evidence Locker style: an asymmetric household case-workbench uses editorial records,
 * physical-item labels, and clear status evidence—not generic dashboard decoration.
 */
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArchiveRestore,
  Check,
  ChevronRight,
  CircleCheck,
  Clock3,
  ClipboardCheck,
  PackageCheck,
  RefreshCcw,
  ShieldCheck,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  approveRequest,
  consumeRequest,
  expireAndDiscard,
  FoodItem,
  FridgeState,
  itemTotal,
  makeInitialState,
  PortionRequest,
  reconcileInventory,
  recordDirectUse,
  reservePortion,
} from "@/lib/fridgeEngine";

const heroImage = "/manus-storage/fridgepolice-evidence-hero_17e5406e.png";
const identityImage = "/manus-storage/fridgepolice-inventory-card_a527eec5.png";
const correctionImage = "/manus-storage/fridgepolice-reconciliation-card_41ef3efa.png";
const logoImage = "/manus-storage/fridgepolice-logo_9ebd718c.png";

const statusLabel: Record<FoodItem["status"], string> = {
  active: "Active record",
  missing: "Missing in fridge",
  disposed: "Disposed",
};

const formatStamp = (iso: string) =>
  new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

function Meter({ item }: { item: FoodItem }) {
  return (
    <div className="quantity-wrap" aria-label={`${item.name} quantity evidence`}>
      <div className="quantity-meter">
        <span className="meter-available" style={{ width: `${item.availablePct}%` }} />
        <span className="meter-reserved" style={{ width: `${item.reservedPct}%` }} />
        <span className="meter-consumed" style={{ width: `${item.consumedPct}%` }} />
        <span className="meter-disposed" style={{ width: `${item.disposedPct}%` }} />
      </div>
      <div className="meter-key">
        <span><i className="key-dot available" />available {item.availablePct}%</span>
        <span><i className="key-dot reserved" />held {item.reservedPct}%</span>
        <span><i className="key-dot disposed" />removed {item.disposedPct}%</span>
      </div>
    </div>
  );
}

function ItemCard({
  item,
  requests,
  onApprove,
  onConsume,
  onUse,
}: {
  item: FoodItem;
  requests: PortionRequest[];
  onApprove: (id: string) => void;
  onConsume: (id: string) => void;
  onUse: (id: string) => void;
}) {
  const openRequests = requests.filter((request) => request.status === "pending" || request.status === "approved");
  const totalIsValid = itemTotal(item) === 100;
  return (
    <article className={`evidence-card ${item.status !== "active" ? "record-closed" : ""}`}>
      <div className="evidence-header">
        <div>
          <p className="case-id">{item.caseId}</p>
          <h3>{item.name}</h3>
          <p className="item-meta">Owner: <strong>{item.owner}</strong> · {item.unit} · ${item.cost.toFixed(2)}</p>
        </div>
        <span className={`stamp stamp-${item.status}`}>{statusLabel[item.status]}</span>
      </div>

      <Meter item={item} />

      <div className="evidence-footer">
        <span className={totalIsValid ? "invariant-ok" : "invariant-fail"}>
          <ShieldCheck size={14} /> {totalIsValid ? "100% accounted" : "record mismatch"}
        </span>
        {item.status === "active" && item.name === "Ketchup" && (
          <button className="text-action" onClick={() => onUse(item.id)}>
            <Utensils size={14} /> Log 25% use
          </button>
        )}
      </div>

      {openRequests.length > 0 && (
        <div className="claim-list">
          {openRequests.map((request) => (
            <div className="claim-row" key={request.id}>
              <div>
                <span className={`request-status request-${request.status}`}>{request.status}</span>
                <strong>{request.requester}</strong> holds {request.amountPct}%
                {request.expiresAt && <small>Expires {formatStamp(request.expiresAt)}</small>}
              </div>
              <div className="claim-controls">
                {request.status === "pending" && <button onClick={() => onApprove(request.id)}>Approve</button>}
                {request.status === "approved" && <button className="consume" onClick={() => onConsume(request.id)}>Confirm eaten</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function Home() {
  const [state, setState] = useState<FridgeState>(() => makeInitialState());
  const [scenario, setScenario] = useState<1 | 2 | 3 | 4>(1);
  const commit = (transition: (current: FridgeState) => FridgeState) => setState((current) => transition(current));
  const pizza = state.items.find((item) => item.id === "pizza-alex-001")!;
  const pasta = state.items.find((item) => item.id === "pasta-alex-003")!;
  const ketchupA = state.items.find((item) => item.id === "ketchup-alex-841")!;
  const ketchupC = state.items.find((item) => item.id === "ketchup-casey-842")!;
  const juice = state.items.find((item) => item.id === "juice-alex-090")!;
  const activeClaims = useMemo(
    () => state.requests.filter((request) => request.status === "pending" || request.status === "approved"),
    [state.requests],
  );
  const accountedItems = state.items.filter((item) => itemTotal(item) === 100).length;
  const scenarioCopy = {
    1: {
      kicker: "01 · concurrency collision",
      title: "The last slice cannot be promised twice.",
      body: "A request reserves the portion before approval. The next request evaluates the fresh record, not a stale screenshot.",
    },
    2: {
      kicker: "02 · spoilage ghost",
      title: "Old approval is not a permanent claim.",
      body: "The stale pasta claim has passed its expiry. Resolve it as spoilage, and it leaves no consumption charge behind.",
    },
    3: {
      kicker: "03 · identity ambiguity",
      title: "Same label. Different physical record.",
      body: "These two bottles look the same, but their case IDs point every usage update to the correct owner’s item.",
    },
    4: {
      kicker: "04 · reality desync",
      title: "When the fridge disagrees, correct the record.",
      body: "Orange juice was recorded as full. A physical check says it is gone, so the system records the discrepancy instead of preserving a convenient fiction.",
    },
  } as const;

  return (
    <div className="app-shell">
      <aside className="record-rail">
        <div className="brand-lockup">
          <img src={logoImage} alt="FridgePolice verification mark" />
          <div><span>Fridge</span><strong>POLICE</strong></div>
        </div>
        <div className="rail-rule" />
        <p className="rail-kicker">Shared fridge register</p>
        <p className="rail-copy">Four roommates. One record of what is actually there.</p>
        <nav className="case-nav" aria-label="Scenario navigation">
          {([1, 2, 3, 4] as const).map((number) => (
            <button key={number} className={scenario === number ? "case-current" : ""} onClick={() => setScenario(number)}>
              <span>0{number}</span> {(["Collision", "Spoilage", "Identity", "Reality"] as const)[number - 1]}
            </button>
          ))}
        </nav>
        <div className="rail-bottom">
          <p className="case-id">SYSTEM RULE</p>
          <p>Only <strong>confirmed consumption</strong> enters the cost ledger.</p>
        </div>
      </aside>

      <main className="case-workbench">
        <header className="topbar">
          <div>
            <p className="case-id">FRIDGEPOLICE / LIVE PROTOTYPE</p>
            <h1>Shared food, <em>defensible</em> records.</h1>
          </div>
          <button className="reset-button" onClick={() => setState(makeInitialState())}><RefreshCcw size={15} /> Reset case file</button>
        </header>

        <section className="hero-panel">
          <div className="hero-copy">
            <p className="case-id">State before stories</p>
            <h2>Keep the digital fridge honest when roommates are not.</h2>
            <p>Reserve before approval, expire stale claims, identify physical items, and reconcile what the app says with what the shelf says.</p>
            <div className="hero-stat-row">
              <span><ClipboardCheck size={17} /><strong>{accountedItems}/5</strong> records accounted</span>
              <span><Clock3 size={17} /><strong>{activeClaims.length}</strong> active claim{activeClaims.length === 1 ? "" : "s"}</span>
            </div>
          </div>
          <img src={heroImage} alt="Evidence tags and shared fridge inventory" />
        </section>

        <section className="section-heading">
          <div><p className="case-id">Evidence shelf</p><h2>Current food records</h2></div>
          <p>Each bar must sum to 100%. That is the rule that keeps a missing slice from becoming imagined food.</p>
        </section>

        <div className="inventory-grid">
          {state.items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              requests={state.requests.filter((request) => request.itemId === item.id)}
              onApprove={(id) => commit((current) => approveRequest(current, id))}
              onConsume={(id) => commit((current) => consumeRequest(current, id))}
              onUse={(id) => commit((current) => recordDirectUse(current, id, "Jordan", 25))}
            />
          ))}
        </div>

        <section className="ledger-section">
          <div className="section-heading compact"><div><p className="case-id">Consumption ledger</p><h2>Costs follow what was eaten</h2></div></div>
          {state.ledger.length === 0 ? (
            <div className="empty-ledger"><ArchiveRestore size={20} /> No charges yet. Approvals and spoiled food do not create a debt.</div>
          ) : (
            <div className="ledger-list">
              {state.ledger.map((entry) => {
                const item = state.items.find((candidate) => candidate.id === entry.itemId);
                return <div className="ledger-row" key={entry.id}><span className="case-id">{entry.id}</span><strong>{entry.diner}</strong><span>{item?.caseId}</span><span>{entry.note}</span><b>${entry.amount.toFixed(2)}</b></div>;
              })}
            </div>
          )}
        </section>
      </main>

      <aside className="incident-desk">
        <div className="desk-heading"><p className="case-id">Active incident</p><span className="live-dot">live</span></div>
        <p className="scenario-number">{scenarioCopy[scenario].kicker}</p>
        <h2>{scenarioCopy[scenario].title}</h2>
        <p className="scenario-body">{scenarioCopy[scenario].body}</p>

        {scenario === 1 && (
          <div className="action-case">
            <div className="portion-tally"><strong>{pizza.availablePct}%</strong><span>pizza still available</span></div>
            <button className="action-primary" onClick={() => commit((current) => reservePortion(current, pizza.id, "Jordan", 25))}>Jordan requests last 25% <ChevronRight size={16} /></button>
            <button className="action-secondary" onClick={() => commit((current) => reservePortion(current, pizza.id, "Casey", 25))}>Casey requests last 25%</button>
            <button className="action-text" onClick={() => commit((current) => reservePortion(reservePortion(current, pizza.id, "Jordan", 25), pizza.id, "Casey", 25))}>Run simultaneous-request test</button>
          </div>
        )}
        {scenario === 2 && (
          <div className="action-case split-visual">
            <div className="portion-tally"><strong>{pasta.reservedPct}%</strong><span>stale claim currently held</span></div>
            <button className="action-danger" onClick={() => commit((current) => expireAndDiscard(current, pasta.id, "pasta spoiled before collection"))}><Trash2 size={16} /> Expire claim & discard pasta</button>
            <p className="small-note">Jordan is not charged because the ledger records consumption, not approval.</p>
          </div>
        )}
        {scenario === 3 && (
          <div className="action-case media-case">
            <img src={identityImage} alt="Two separately tagged ketchup bottles" />
            <div className="identity-rows"><span><i />{ketchupA.caseId} · Alex · {ketchupA.availablePct}%</span><span><i />{ketchupC.caseId} · Casey · {ketchupC.availablePct}%</span></div>
            <button className="action-primary" onClick={() => commit((current) => recordDirectUse(current, ketchupA.id, "Jordan", 25))}>Use Alex’s tagged bottle <ChevronRight size={16} /></button>
          </div>
        )}
        {scenario === 4 && (
          <div className="action-case media-case">
            <img src={correctionImage} alt="Empty orange juice record correction illustration" />
            <div className="portion-tally"><strong>{juice.availablePct}%</strong><span>recorded orange juice</span></div>
            <button className="action-danger" onClick={() => commit((current) => reconcileInventory(current, juice.id, 0, "carton missing during physical check"))}><AlertTriangle size={16} /> Correct: juice is gone</button>
          </div>
        )}

        <div className="audit-panel">
          <div className="audit-heading"><p className="case-id">Audit trail</p><PackageCheck size={16} /></div>
          <div className="audit-list">
            {state.activity.slice(0, 7).map((entry) => (
              <div className={`audit-entry ${entry.tone}`} key={entry.id}>
                <span className="audit-mark">{entry.tone === "good" ? <Check size={12} /> : entry.tone === "warn" ? <AlertTriangle size={12} /> : <CircleCheck size={12} />}</span>
                <p>{entry.message}<small>{entry.id} · {formatStamp(entry.at)}</small></p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
