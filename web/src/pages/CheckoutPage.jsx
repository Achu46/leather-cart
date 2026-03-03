import { httpsCallable } from "firebase/functions";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AddressMapInput from "../components/AddressMapInput";
import AnimatedPage from "../components/AnimatedPage";
import { db, functions } from "../lib/firebase";
import { formatCurrency } from "../lib/money";
import { loadRazorpayScript } from "../lib/razorpay";
import { useAuth } from "../state/AuthContext";
import { useCart } from "../state/CartContext";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, totals, clearCart } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [address, setAddress] = useState({
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    postalCode: "",
    country: "IN",
    lat: null,
    lng: null
  });

  const canCheckout = useMemo(() => {
    return (
      items.length > 0 &&
      address.fullName &&
      address.phone &&
      address.addressLine &&
      address.city &&
      address.state &&
      address.postalCode
    );
  }, [items.length, address]);

  async function submitCheckout() {
    if (!canCheckout) return;
    setLoading(true);
    setError("");
    try {
      const orderRef = doc(db, "orders", crypto.randomUUID());
      await setDoc(orderRef, {
        userId: user.uid,
        status: "pending_payment",
        items,
        pricing: totals,
        shippingAddress: address,
        paymentStatus: "unpaid",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const createRazorpayOrder = httpsCallable(functions, "createRazorpayOrder");
      const response = await createRazorpayOrder({
        orderId: orderRef.id
      });

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded || !window.Razorpay) {
        throw new Error("Razorpay SDK failed to load.");
      }

      const verifyRazorpayPayment = httpsCallable(functions, "verifyRazorpayPayment");
      const paymentData = response.data;
      const razorpay = new window.Razorpay({
        key: paymentData.keyId,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: "LeatherCraft",
        description: `Order ${orderRef.id.slice(0, 8)}`,
        order_id: paymentData.razorpayOrderId,
        prefill: {
          name: address.fullName || user.displayName || "",
          email: user.email || "",
          contact: address.phone || ""
        },
        handler: async (paymentResponse) => {
          await verifyRazorpayPayment({
            orderId: orderRef.id,
            razorpayOrderId: paymentResponse.razorpay_order_id,
            razorpayPaymentId: paymentResponse.razorpay_payment_id,
            razorpaySignature: paymentResponse.razorpay_signature
          });
          clearCart();
          navigate("/orders");
        },
        modal: {
          ondismiss: () => setLoading(false)
        },
        theme: {
          color: "#8c4a2f"
        }
      });

      razorpay.on("payment.failed", () => {
        setLoading(false);
        setError("Payment failed. Please try again.");
      });

      razorpay.open();
    } catch (err) {
      setError(err.message || "Checkout failed.");
      setLoading(false);
    }
  }

  if (!items.length) {
    return (
      <section className="glass mx-auto max-w-lg space-y-3 p-10 text-center">
        <p>Cart is empty.</p>
        <button type="button" className="btn-secondary" onClick={() => navigate("/")}>
          Back to shop
        </button>
      </section>
    );
  }

  return (
    <AnimatedPage>
      <section className="grid gap-6 lg:grid-cols-[1.6fr,1fr]">
        <div className="glass space-y-4 p-6">
          <h1 className="text-3xl font-black">Secure Checkout</h1>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              placeholder="Full name"
              value={address.fullName}
              onChange={(e) => setAddress((s) => ({ ...s, fullName: e.target.value }))}
              className="input-field"
            />
            <input
              placeholder="Phone"
              value={address.phone}
              onChange={(e) => setAddress((s) => ({ ...s, phone: e.target.value }))}
              className="input-field"
            />
            <input
              placeholder="City"
              value={address.city}
              onChange={(e) => setAddress((s) => ({ ...s, city: e.target.value }))}
              className="input-field"
            />
            <input
              placeholder="State"
              value={address.state}
              onChange={(e) => setAddress((s) => ({ ...s, state: e.target.value }))}
              className="input-field"
            />
            <input
              placeholder="Postal code"
              value={address.postalCode}
              onChange={(e) => setAddress((s) => ({ ...s, postalCode: e.target.value }))}
              className="input-field sm:col-span-2"
            />
          </div>
          <AddressMapInput value={address} onChange={setAddress} />
          {error && <p className="text-sm font-medium text-red-500">{error}</p>}
        </div>

        <aside className="glass h-fit space-y-3 p-6">
          <h2 className="text-xl font-black">Payment Summary</h2>
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(totals.subtotal, "inr")}</span>
          </p>
          <p className="flex justify-between">
            <span>Shipping</span>
            <span>{formatCurrency(totals.shipping, "inr")}</span>
          </p>
          <p className="flex justify-between">
            <span>Tax</span>
            <span>{formatCurrency(totals.tax, "inr")}</span>
          </p>
          <p className="flex justify-between border-t border-zinc-200 pt-3 text-lg font-black dark:border-zinc-700">
            <span>Total</span>
            <span>{formatCurrency(totals.total, "inr")}</span>
          </p>
          <button
            type="button"
            disabled={!canCheckout || loading}
            onClick={submitCheckout}
            className="btn-primary mt-2 w-full"
          >
            {loading ? "Processing..." : "Pay with Razorpay"}
          </button>
        </aside>
      </section>
    </AnimatedPage>
  );
}
