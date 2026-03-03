import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import AnimatedPage from "../components/AnimatedPage";
import { formatCurrency } from "../lib/money";
import { useCart } from "../state/CartContext";

export default function CartPage() {
  const { items, totals, removeFromCart, updateQuantity } = useCart();

  if (!items.length) {
    return (
      <AnimatedPage>
        <section className="glass mx-auto max-w-xl space-y-3 p-10 text-center">
          <h2 className="text-2xl font-black">Your cart is empty</h2>
          <p className="text-zinc-500">Add handcrafted leather products to start checkout.</p>
          <div>
            <Link to="/" className="btn-primary">
              Continue Shopping
            </Link>
          </div>
        </section>
      </AnimatedPage>
    );
  }

  return (
    <AnimatedPage>
      <section className="grid gap-6 lg:grid-cols-[1.5fr,1fr]">
        <div className="space-y-3">
          <h1 className="text-3xl font-black">Your Cart</h1>
          {items.map((item) => (
            <motion.article
              layout
              key={item.id}
              className="glass flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <img src={item.image} alt={item.name} className="h-20 w-20 rounded-xl object-cover" />
                <div>
                  <h3 className="font-bold">{item.name}</h3>
                  <p className="text-sm text-zinc-500">
                    {formatCurrency(item.price, item.currency)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateQuantity(item.id, Number(e.target.value))}
                  className="input-field w-20"
                />
                <button type="button" className="text-sm font-semibold text-red-500" onClick={() => removeFromCart(item.id)}>
                  Remove
                </button>
              </div>
            </motion.article>
          ))}
        </div>

        <aside className="glass h-fit space-y-2 p-6">
          <h2 className="text-xl font-black">Order Summary</h2>
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(totals.subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span>Shipping</span>
            <span>{formatCurrency(totals.shipping)}</span>
          </p>
          <p className="flex justify-between">
            <span>Tax</span>
            <span>{formatCurrency(totals.tax)}</span>
          </p>
          <p className="flex justify-between border-t border-zinc-200 pt-3 text-lg font-black dark:border-zinc-700">
            <span>Total</span>
            <span>{formatCurrency(totals.total)}</span>
          </p>
          <Link to="/checkout" className="btn-primary mt-4 w-full">
            Proceed to Checkout
          </Link>
        </aside>
      </section>
    </AnimatedPage>
  );
}
