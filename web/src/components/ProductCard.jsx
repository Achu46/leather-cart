import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { formatCurrency } from "../lib/money";
import { useCart } from "../state/CartContext";

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  return (
    <motion.article
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="glass overflow-hidden shadow-glow"
    >
      <img
        src={product.images?.[0]}
        alt={product.name}
        className="h-64 w-full object-cover transition duration-500 hover:scale-105"
      />
      <div className="space-y-3 p-4">
        <div>
          <h3 className="text-lg font-bold">{product.name}</h3>
          <p className="text-xs uppercase tracking-wider text-zinc-500">{product.category}</p>
        </div>
        <p className="text-xl font-black text-brand-700 dark:text-brand-300">
          {formatCurrency(product.price, product.currency)}
        </p>
        <div className="flex gap-2">
          <Link to={`/products/${product.id}`} className="btn-secondary flex-1">
            View
          </Link>
          <button type="button" onClick={() => addToCart(product)} className="btn-primary flex-1">
            Add
          </button>
        </div>
      </div>
    </motion.article>
  );
}
