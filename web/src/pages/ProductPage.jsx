import { doc, getDoc } from "firebase/firestore";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import AnimatedPage from "../components/AnimatedPage";
import BrandLoader from "../components/BrandLoader";
import { fallbackProducts } from "../data/fallbackProducts";
import { db } from "../lib/firebase";
import { formatCurrency } from "../lib/money";
import { useCart } from "../state/CartContext";

export default function ProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const snapshot = await getDoc(doc(db, "products", id));
        if (snapshot.exists()) {
          setProduct({ id: snapshot.id, ...snapshot.data() });
        } else {
          const fallback = fallbackProducts.find((p) => p.id === id);
          setProduct(fallback || null);
        }
      } catch {
        const fallback = fallbackProducts.find((p) => p.id === id);
        setProduct(fallback || null);
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [id]);

  if (loading) return <BrandLoader label="Loading product details..." fullPage />;
  if (!product) return <p className="py-12 text-center">Product not found.</p>;

  return (
    <AnimatedPage>
      <article className="grid gap-8 lg:grid-cols-2">
        <motion.img
          layout
          src={product.images?.[0]}
          alt={product.name}
          className="h-[500px] w-full rounded-3xl object-cover shadow-glow"
        />
        <div className="glass flex flex-col gap-4 p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-brand-600">{product.category}</p>
          <h1 className="text-3xl font-black">{product.name}</h1>
          <p className="text-3xl font-black text-brand-700 dark:text-brand-300">
            {formatCurrency(product.price, product.currency)}
          </p>
          <p className="leading-relaxed text-zinc-600 dark:text-zinc-300">{product.description}</p>
          <button type="button" className="btn-primary mt-4 w-fit" onClick={() => addToCart(product)}>
            Add to Cart
          </button>
        </div>
      </article>
    </AnimatedPage>
  );
}
