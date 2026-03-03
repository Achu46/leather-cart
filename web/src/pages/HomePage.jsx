import { collection, getDocs, query, where } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import AnimatedPage from "../components/AnimatedPage";
import BrandLoader from "../components/BrandLoader";
import ProductCard from "../components/ProductCard";
import { getFallbackByCategory } from "../data/fallbackProducts";
import { db } from "../lib/firebase";

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setNotice("");
      setDemoMode(false);
      try {
        const ref = collection(db, "products");
        const q = filter === "all" ? ref : query(ref, where("category", "==", filter));
        const snapshot = await getDocs(q);
        const liveProducts = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }));

        if (liveProducts.length === 0) {
          setProducts(getFallbackByCategory(filter));
          setDemoMode(true);
          setNotice("No products found in Firestore. Import `seed/products.json` into `products` collection.");
        } else {
          setProducts(liveProducts);
        }
      } catch (error) {
        setProducts(getFallbackByCategory(filter));
        setDemoMode(true);
        setNotice(`Firebase read blocked (${error.code || "unknown_error"}). Using demo catalog.`);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [filter]);

  const categories = useMemo(() => ["all", "bag", "belt", "wallet"], []);

  return (
    <AnimatedPage>
      <section className="space-y-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="glass relative overflow-hidden p-8 shadow-glow"
        >
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-400/30 blur-3xl" />
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-brand-600">
            Premium Leather Collection
          </p>
          <h1 className="max-w-2xl text-4xl font-black leading-tight md:text-5xl">
            Crafted Bags, Wallets and Belts for Everyday Luxury
          </h1>
          <p className="mt-3 max-w-2xl text-zinc-600 dark:text-zinc-300">
            Shop modern artisan leather products with secure checkout, live order updates, and map-based shipping.
          </p>
        </motion.div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                cat === filter
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-brand-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              }`}
              onClick={() => setFilter(cat)}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>

        {(demoMode || notice) && (
          <div className="flex items-center gap-2 text-sm">
            {demoMode && (
              <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                Demo Mode
              </span>
            )}
            {notice && <span className="text-zinc-500 dark:text-zinc-300">{notice}</span>}
          </div>
        )}

        {loading ? (
          <BrandLoader label="Curating handcrafted products..." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </AnimatedPage>
  );
}
