import { useEffect, useState } from "react";
import { collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { motion } from "framer-motion";
import { db } from "../lib/firebase";
import { useAuth } from "../state/AuthContext";
import AnimatedPage from "../components/AnimatedPage";
import BrandLoader from "../components/BrandLoader";
import { ShoppingBag, Package, Wallet, Calendar, ArrowRight, User as UserIcon } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";

export default function ProfilePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalOrders: 0, totalSpent: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function fetchUserData() {
      try {
        const q = query(
          collection(db, "orders"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        const orders = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        const spent = orders
          .filter(o => o.paymentStatus === "paid")
          .reduce((acc, curr) => acc + (curr.total || 0), 0);
          
        setStats({ totalOrders: orders.length, totalSpent: spent });
        setRecentOrders(orders.slice(0, 3));
      } catch (err) {
        console.error("Error fetching profile data:", err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchUserData();
  }, [user]);

  if (loading) return <BrandLoader label="Gathering your collection..." fullPage />;

  return (
    <AnimatedPage>
      <div className="space-y-12">
        {/* Header Section */}
        <section className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
          <div className="relative">
            <div className="h-24 w-24 overflow-hidden rounded-full bg-brand-600/10 ring-4 ring-white shadow-glow dark:ring-zinc-900">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-brand-600 text-white text-3xl font-black">
                  {user.displayName?.[0] || user.email?.[0]?.toUpperCase()}
                </div>
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-600 shadow-md dark:bg-zinc-800">
              <UserIcon className="h-4 w-4" />
            </div>
          </div>
          
          <div className="space-y-1">
            <h1 className="text-4xl font-black tracking-tight">{user.displayName || "LeatherCrafter"}</h1>
            <p className="text-zinc-500">{user.email}</p>
            <div className="flex items-center justify-center gap-4 pt-2 md:justify-start">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-zinc-400">
                <Calendar className="h-3 w-3" />
                Since {user.metadata?.creationTime ? format(new Date(user.metadata.creationTime), "MMM yyyy") : "Artifacts"}
              </span>
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid gap-6 sm:grid-cols-3">
          {[
            { label: "Total Orders", value: stats.totalOrders, icon: Package, color: "bg-blue-500" },
            { label: "Total Spent", value: `$${stats.totalSpent.toFixed(2)}`, icon: Wallet, color: "bg-emerald-500" },
            { label: "Current Items", value: recentOrders.length, icon: ShoppingBag, color: "bg-orange-500" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass p-6"
            >
              <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl text-white ${stat.color} shadow-lg shadow-${stat.color.split("-")[1]}-500/20`}>
                <stat.icon className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold uppercase tracking-wider text-zinc-400">{stat.label}</p>
              <p className="mt-1 text-2xl font-black">{stat.value}</p>
            </motion.div>
          ))}
        </section>

        {/* Recent Orders Table */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black tracking-tight">Recent Orders</h2>
            <Link to="/orders" className="flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="glass overflow-hidden">
            {recentOrders.length > 0 ? (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-6 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/50">
                    <div className="space-y-1">
                      <p className="font-bold">Order #{order.id.slice(-6).toUpperCase()}</p>
                      <p className="text-xs text-zinc-500">
                        {order.createdAt?.seconds 
                          ? format(new Date(order.createdAt.seconds * 1000), "MMMM dd, yyyy")
                          : "Processing..."}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-brand-600">${(order.total || 0).toFixed(2)}</p>
                      <span className="inline-block rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:bg-zinc-800">
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center">
                <p className="text-zinc-500">You haven't placed any orders yet.</p>
                <Link to="/" className="mt-4 inline-block btn-primary px-8">
                  Start Shopping
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </AnimatedPage>
  );
}
