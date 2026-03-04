import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { 
  Package, 
  ShoppingCart, 
  DollarSign, 
  Clock, 
  TrendingUp, 
  ArrowRight,
  Wallet,
  Activity
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from "recharts";
import { db } from "../../lib/firebase";
import { formatCurrency } from "../../lib/money";
import BrandLoader from "../../components/BrandLoader";
import { format, subDays, startOfDay, isWithinInterval } from "date-fns";

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur transition-all hover:bg-zinc-900/60">
      <div className="flex items-start justify-between">
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-white">{value}</p>
          {sub && <p className="mt-1 text-xs text-zinc-500">{sub}</p>}
        </div>
        <div className={`relative z-10 rounded-xl p-3 ${color} shadow-lg ring-1 ring-white/10`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      <div className={`absolute -right-4 -top-4 h-24 w-24 rounded-full opacity-10 blur-3xl ${color}`} />
    </div>
  );
}

const ORDER_STATUS_BADGE = {
  processing: "badge-blue",
  packed: "badge-yellow",
  shipped: "badge-yellow",
  out_for_delivery: "badge-yellow",
  delivered: "badge-green",
  cancelled: "badge-red",
  pending_payment: "badge-zinc"
};

const PAYMENT_BADGE = {
  paid: "badge-green",
  unpaid: "badge-red",
  refunded: "badge-blue"
};

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let loaded = 0;
    const check = () => { if (++loaded === 2) setLoading(false); };

    // Real-time orders
    const unsubOrders = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc")),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        check();
      },
      (err) => { console.error("Orders sync failed:", err); check(); }
    );

    // Real-time products
    const unsubProducts = onSnapshot(
      collection(db, "products"), 
      (snap) => {
        setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        check();
      },
      (err) => { console.error("Products sync failed:", err); check(); }
    );

    return () => { unsubOrders(); unsubProducts(); };
  }, []);

  // Analytics Data Preparation
  const chartData = useMemo(() => {
    if (orders.length === 0) return [];
    
    // Last 7 days
    const days = [...Array(7)].map((_, i) => {
      const d = subDays(new Date(), i);
      return {
        date: format(d, "MMM dd"),
        rawDate: startOfDay(d),
        revenue: 0,
        orders: 0
      };
    }).reverse();

    orders.forEach(order => {
      if (!order.createdAt) return;
      const orderDate = new Date(order.createdAt.seconds * 1000);
      const day = days.find(d => 
        format(d.rawDate, "yyyy-MM-dd") === format(orderDate, "yyyy-MM-dd")
      );
      if (day) {
        day.orders += 1;
        if (order.paymentStatus === "paid") {
          day.revenue += (order.total || order.pricing?.total || 0);
        }
      }
    });

    return days;
  }, [orders]);

  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + (o.total || o.pricing?.total || 0), 0);

  const pending = orders.filter((o) =>
    !["delivered", "cancelled"].includes(o.status)
  ).length;

  if (loading) return <BrandLoader label="Synthesizing store analytics..." fullPage />;

  return (
    <section className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-black text-white">Operations Command</h1>
          <p className="mt-1 text-sm text-zinc-500">Real-time store performance and logistics tracking.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-zinc-900/50 p-1 ring-1 ring-white/5">
            <div className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-brand-600">
                <Activity className="h-3.5 w-3.5 animate-pulse" />
                LIVE SYSTEM
            </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard 
            icon={DollarSign} 
            label="Gross Revenue" 
            value={formatCurrency(totalRevenue, "inr")} 
            sub="Settled earnings" 
            color="bg-emerald-600" 
        />
        <StatCard 
            icon={Wallet} 
            label="Account Balance" 
            value={formatCurrency(totalRevenue * 0.95, "inr")} 
            sub="Available after fees" 
            color="bg-violet-600" 
        />
        <StatCard 
            icon={ShoppingCart} 
            label="Total Volume" 
            value={orders.length} 
            sub="Processed orders" 
            color="bg-blue-600" 
        />
        <StatCard 
            icon={Clock} 
            label="Live Backlog" 
            value={pending} 
            sub="Needs fulfillment" 
            color="bg-amber-600" 
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Chart */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold text-white">
                <TrendingUp className="h-4 w-4 text-brand-600" />
                Revenue Trajectory (7D)
              </h2>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a87539" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#a87539" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#71717a', fontSize: 10 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#71717a', fontSize: 10 }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#a87539" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorRev)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur">
            <h2 className="mb-6 font-bold text-white">Inventory Saturation</h2>
            <div className="space-y-4">
                {products.sort((a,b) => (a.stock || 0) - (b.stock || 0)).slice(0, 3).map(p => (
                    <div key={p.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                            <span className="font-medium text-zinc-300">{p.name}</span>
                            <span className={p.stock < 10 ? "text-red-400 font-bold" : "text-zinc-500"}>
                                {p.stock} units
                            </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                            <div 
                                className={`h-full transition-all ${p.stock < 10 ? 'bg-red-500' : 'bg-brand-600'}`}
                                style={{ width: `${Math.min(100, (p.stock / 50) * 100)}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
          </div>
        </div>

        {/* Side Panel: Recent Orders */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 backdrop-blur">
          <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
            <h2 className="font-bold text-white">Fulfillment Feed</h2>
            <Link to="/admin/orders" className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white">
              All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-zinc-800">
            {orders.slice(0, 8).map((order) => (
              <div key={order.id} className="group flex items-center justify-between px-6 py-4 text-sm transition-colors hover:bg-white/5 cursor-default">
                <div className="min-w-0">
                  <p className="font-bold text-white group-hover:text-brand-600">#{order.id.slice(-6).toUpperCase()}</p>
                  <p className="truncate text-[10px] text-zinc-500 uppercase tracking-tighter">
                    {order.shippingAddress?.fullName || "Guest"} • {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-black text-white">{formatCurrency(order.total || order.pricing?.total, "inr")}</p>
                  <div className={`mt-1 inline-block text-[10px] font-black uppercase tracking-tighter ${
                    order.status === 'delivered' ? 'text-emerald-500' : 
                    order.status === 'cancelled' ? 'text-red-500' : 'text-amber-500'
                  }`}>
                    {order.status?.replace(/_/g, " ")}
                  </div>
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center opacity-50">
                  <ShoppingCart className="mb-2 h-8 w-8" />
                  <p className="text-xs">Incoming feed empty</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
