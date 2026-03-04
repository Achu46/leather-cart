import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import AnimatedPage from "../components/AnimatedPage";
import ProductCard from "../components/ProductCard";
import { Filter, SlidersHorizontal, Search as SearchIcon } from "lucide-react";

const SORT_OPTIONS = [
  { label: "Newest Arrivals", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("newest");
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    const qProducts = query(collection(db, "products"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(qProducts, (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  const categories = ["All", ...new Set(products.map(p => p.category))];

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(q.toLowerCase()) || 
                          p.category.toLowerCase().includes(q.toLowerCase());
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }).sort((a, b) => {
    if (sortBy === "price_asc") return a.price - b.price;
    if (sortBy === "price_desc") return b.price - a.price;
    return b.createdAt?.seconds - a.createdAt?.seconds;
  });

  return (
    <AnimatedPage>
      <div className="space-y-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              {q ? `Results for "${q}"` : "Discover Collection"}
            </h1>
            <p className="mt-1 text-zinc-500">
              Found {filteredProducts.length} premium pieces
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white p-1 shadow-sm dark:bg-zinc-900">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setSortBy(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    sortBy === opt.value
                      ? "bg-brand-600 text-white shadow-md shadow-brand-600/20"
                      : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-4">
          {/* Filters Sidebar */}
          <aside className="space-y-6 lg:col-span-1">
            <div className="glass space-y-4 p-6">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-zinc-400 text-[10px]">
                <Filter className="h-3 w-3" />
                Categories
              </div>
              <div className="flex flex-col gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                      selectedCategory === cat
                        ? "bg-brand-600/10 font-bold text-brand-600"
                        : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {cat}
                    {selectedCategory === cat && <div className="h-1.5 w-1.5 rounded-full bg-brand-600" />}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Results Grid */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-800" />
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((p) => (
                  <ProductCard key={p.id} {...p} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900">
                  <SearchIcon className="h-10 w-10 text-zinc-300" />
                </div>
                <h3 className="text-xl font-bold">No results found</h3>
                <p className="mt-2 max-w-xs text-zinc-500">
                  Try adjusting your keywords or category filters to find what you're looking for.
                </p>
                <button
                  onClick={() => {
                    setSearchParams({});
                    setSelectedCategory("All");
                  }}
                  className="mt-6 font-bold text-brand-600 hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
}
