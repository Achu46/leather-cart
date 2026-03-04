import { collection, onSnapshot, orderBy, query, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { useEffect, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { CheckCircle, XCircle, ChevronDown, ChevronUp, Loader2, Package, MapPin, CreditCard, User } from "lucide-react";
import { db, functions } from "../../lib/firebase";
import { formatCurrency } from "../../lib/money";
import BrandLoader from "../../components/BrandLoader";

const STATUS_STEPS = ["processing", "packed", "shipped", "out_for_delivery", "delivered"];

const STATUS_LABELS = {
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  pending_payment: "Pending Payment"
};

const PAYMENT_BADGE_MAP = {
  paid: "badge-green",
  unpaid: "badge-red",
  refunded: "badge-blue"
};

const STATUS_BADGE_MAP = {
  processing: "badge-blue",
  packed: "badge-yellow",
  shipped: "badge-yellow",
  out_for_delivery: "badge-yellow",
  delivered: "badge-green",
  cancelled: "badge-red",
  pending_payment: "badge-zinc"
};

function StatusTimeline({ status }) {
  const currentIdx = STATUS_STEPS.indexOf(status);
  const isCancelled = status === "cancelled";
  return (
    <div className="flex items-center gap-1">
      {STATUS_STEPS.map((step, idx) => {
        const done = !isCancelled && idx <= currentIdx;
        const active = !isCancelled && idx === currentIdx;
        return (
          <div key={step} className="flex items-center gap-1">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black transition ${
                done
                  ? active
                    ? "bg-blue-500 text-white ring-2 ring-blue-500/40"
                    : "bg-emerald-600 text-white"
                  : "bg-zinc-800 text-zinc-600"
              }`}
              title={STATUS_LABELS[step]}
            >
              {idx + 1}
            </div>
            {idx < STATUS_STEPS.length - 1 && (
              <div className={`h-0.5 w-4 rounded-full ${done && !active ? "bg-emerald-600" : "bg-zinc-800"}`} />
            )}
          </div>
        );
      })}
      {isCancelled && (
        <span className="ml-2 badge badge-red">Cancelled</span>
      )}
    </div>
  );
}

function OrderCard({ order }) {
  const [expanded, setExpanded] = useState(false);
  const [savingId, setSavingId] = useState("");

  async function updateStatus(status) {
    setSavingId("status");
    try {
      const fn = httpsCallable(functions, "updateOrderStatus");
      await fn({ orderId: order.id, status });
    } catch {
      // fallback: update directly
      await updateDoc(doc(db, "orders", order.id), { status, updatedAt: serverTimestamp() });
    } finally {
      setSavingId("");
    }
  }

  async function quickAction(status) {
    setSavingId(status);
    try {
      const fn = httpsCallable(functions, "updateOrderStatus");
      await fn({ orderId: order.id, status });
    } catch {
      await updateDoc(doc(db, "orders", order.id), { status, updatedAt: serverTimestamp() });
    } finally {
      setSavingId("");
    }
  }

  const isActive = !["delivered", "cancelled"].includes(order.status);

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70 transition hover:border-zinc-700">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-black text-white">#{order.id.slice(0, 8).toUpperCase()}</h3>
            <span className={STATUS_BADGE_MAP[order.status] || "badge-zinc"}>
              {STATUS_LABELS[order.status] || order.status}
            </span>
            <span className={PAYMENT_BADGE_MAP[order.paymentStatus] || "badge-zinc"}>
              <CreditCard className="mr-1 inline h-3 w-3" />
              {order.paymentStatus || "unpaid"}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 flex items-center gap-1">
            <User className="h-3 w-3" />
            {order.shippingAddress?.fullName || order.userId?.slice(0, 16)}
            &nbsp;·&nbsp;
            {formatCurrency(order.pricing?.total, order.pricing?.currency || "inr")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Quick actions */}
          {isActive && order.status !== "processing" && order.status !== "pending_payment" && (
            <button
              onClick={() => quickAction("processing")}
              disabled={!!savingId}
              className="flex items-center gap-1.5 rounded-xl border border-blue-700/50 bg-blue-900/30 px-3 py-1.5 text-xs font-semibold text-blue-300 transition hover:bg-blue-900/60"
            >
              {savingId === "processing" ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
              Accept
            </button>
          )}
          {order.status !== "cancelled" && order.status !== "delivered" && (
            <button
              onClick={() => quickAction("cancelled")}
              disabled={!!savingId}
              className="flex items-center gap-1.5 rounded-xl border border-red-700/50 bg-red-900/30 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-900/60"
            >
              {savingId === "cancelled" ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
              Decline
            </button>
          )}
          {/* Status dropdown */}
          <select
            value={order.status}
            onChange={(e) => updateStatus(e.target.value)}
            disabled={!!savingId}
            className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 outline-none transition hover:border-zinc-500"
          >
            {Object.entries(STATUS_LABELS).map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="rounded-xl p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-white"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Status Timeline */}
      <div className="border-t border-zinc-800/60 px-5 py-3">
        <StatusTimeline status={order.status} />
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="grid gap-4 border-t border-zinc-800 p-5 sm:grid-cols-2">
          {/* Items */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-zinc-500">
              <Package className="h-3.5 w-3.5" /> Items
            </p>
            {order.items?.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                {item.image && <img src={item.image} alt={item.name} className="h-10 w-10 rounded-lg object-cover" />}
                <div>
                  <p className="text-sm font-semibold text-white">{item.name}</p>
                  <p className="text-xs text-zinc-500">Qty: {item.quantity} · {formatCurrency(item.price, "inr")}</p>
                </div>
              </div>
            ))}
          </div>
          {/* Address & Pricing */}
          <div className="space-y-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                <MapPin className="h-3.5 w-3.5" /> Shipping Address
              </p>
              <p className="mt-1 text-sm text-zinc-300">{order.shippingAddress?.addressLine}</p>
              <p className="text-xs text-zinc-500">{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}</p>
              <p className="text-xs text-zinc-500">📞 {order.shippingAddress?.phone}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                <CreditCard className="mr-1 inline h-3.5 w-3.5" />Payment
              </p>
              <div className="mt-1 space-y-0.5 text-xs text-zinc-400">
                <p className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(order.pricing?.subtotal, "inr")}</span></p>
                <p className="flex justify-between"><span>Shipping</span><span>{formatCurrency(order.pricing?.shipping, "inr")}</span></p>
                <p className="flex justify-between"><span>Tax</span><span>{formatCurrency(order.pricing?.tax, "inr")}</span></p>
                <p className="flex justify-between font-black text-white"><span>Total</span><span>{formatCurrency(order.pricing?.total, "inr")}</span></p>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    
    import("firebase/firestore").then(({ getDocs }) => {
        getDocs(q)
          .then(snap => {
            setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
            setLoading(false);
          })
          .catch(console.error);
    });

    const unsub = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (error) => {
       console.error("Orders snapshot error:", error);
       setLoading(false);
    });
    
    return unsub;
  }, []);

  const FILTERS = ["all", "pending_payment", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"];

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  if (loading) return <BrandLoader label="Loading orders..." fullPage />;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-white">Orders</h1>
        <p className="mt-1 text-sm text-zinc-500">{orders.length} total order{orders.length !== 1 ? "s" : ""}</p>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              filter === f
                ? "border-white/20 bg-white/10 text-white"
                : "border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"
            }`}
          >
            {f === "all" ? "All" : STATUS_LABELS[f] || f} {f === "all" && `(${orders.length})`}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-500">No orders matching this filter.</p>
        ) : (
          filtered.map((order) => <OrderCard key={order.id} order={order} />)
        )}
      </div>
    </section>
  );
}
