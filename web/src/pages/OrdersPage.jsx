import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import AnimatedPage from "../components/AnimatedPage";
import BrandLoader from "../components/BrandLoader";
import { db } from "../lib/firebase";
import { formatCurrency } from "../lib/money";
import { useAuth } from "../state/AuthContext";

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return undefined;
    const q = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );
    return onSnapshot(q, (snapshot) => {
      setOrders(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }))
      );
      setLoading(false);
    });
  }, [user]);

  if (loading) {
    return <BrandLoader label="Syncing your latest orders..." fullPage />;
  }

  return (
    <AnimatedPage>
      <section className="space-y-4">
        <h1 className="text-3xl font-black">Your Orders</h1>
        {!orders.length ? (
          <p className="glass p-6">No orders found.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <article key={order.id} className="glass space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">Order #{order.id.slice(0, 8)}</h3>
                  <p className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                    {order.status}
                  </p>
                </div>
                <p>Payment: {order.paymentStatus}</p>
                <p>Total: {formatCurrency(order.pricing?.total, order.pricing?.currency || "inr")}</p>
                <p className="text-sm text-zinc-500">Ship to: {order.shippingAddress?.addressLine}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </AnimatedPage>
  );
}
