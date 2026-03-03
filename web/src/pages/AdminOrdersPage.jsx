import { httpsCallable } from "firebase/functions";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import AnimatedPage from "../components/AnimatedPage";
import BrandLoader from "../components/BrandLoader";
import { db, functions } from "../lib/firebase";
import { formatCurrency } from "../lib/money";

const STATUSES = ["processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [savingId, setSavingId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, []);

  async function updateStatus(orderId, status) {
    setSavingId(orderId);
    try {
      const fn = httpsCallable(functions, "updateOrderStatus");
      await fn({ orderId, status });
    } finally {
      setSavingId("");
    }
  }

  if (loading) {
    return <BrandLoader label="Loading order operations..." fullPage />;
  }

  return (
    <AnimatedPage>
      <section className="space-y-4">
        <h1 className="text-3xl font-black">Admin Orders</h1>
        <div className="space-y-3">
          {orders.map((order) => (
            <article key={order.id} className="glass space-y-3 p-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-bold">Order #{order.id.slice(0, 8)}</h3>
                <p className="text-sm font-semibold">
                  {formatCurrency(order.pricing?.total, order.pricing?.currency || "inr")}
                </p>
              </div>
              <p className="text-xs text-zinc-500">User: {order.userId}</p>
              <p className="text-sm">Address: {order.shippingAddress?.addressLine}</p>
              <div className="flex items-center gap-3">
                <p className="text-sm font-medium">Current: {order.status}</p>
                <select
                  defaultValue={order.status}
                  onChange={(e) => updateStatus(order.id, e.target.value)}
                  disabled={savingId === order.id}
                  className="input-field max-w-[220px]"
                >
                  <option value={order.status}>{order.status}</option>
                  {STATUSES.filter((s) => s !== order.status).map((status) => (
                    <option value={status} key={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </article>
          ))}
        </div>
      </section>
    </AnimatedPage>
  );
}
