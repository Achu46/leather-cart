import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../state/AuthContext";

export default function SignInPage() {
  const { signInWithGoogle, user } = useAuth();

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <section className="grid min-h-[72vh] place-items-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-md space-y-4 p-8 text-center shadow-glow"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">
          Secure Access
        </p>
        <h1 className="text-3xl font-black">Sign In to LeatherCraft</h1>
        <p className="text-zinc-500">
          Access your cart, order history, and personalized recommendations.
        </p>
        <button type="button" onClick={signInWithGoogle} className="btn-primary w-full">
          Continue with Google
        </button>
      </motion.div>
    </section>
  );
}
