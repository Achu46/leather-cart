import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../state/AuthContext";
import BrandLoader from "../components/BrandLoader";

export default function SignInPage() {
  const { signInWithGoogle, signInWithEmail, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (loading) return <BrandLoader label="Verifying session..." fullPage />;
  if (user) return <Navigate to="/" replace />;

  async function handleEmailLogin(e) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(err.message || "Failed to sign in. Please check your credentials.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="grid min-h-[78vh] place-items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-md space-y-6 p-8 shadow-glow"
      >
        <div className="space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">
            Welcome Back
          </p>
          <h1 className="text-3xl font-black">Sign In</h1>
          <p className="text-sm text-zinc-500">
            Access your artisan leather collection.
          </p>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase text-zinc-500">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="admin@leathercart.com"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase text-zinc-500">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-xs font-semibold text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full py-3"
          >
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-zinc-500 dark:bg-zinc-950">Or continue with</span>
          </div>
        </div>

        <button
          type="button"
          onClick={signInWithGoogle}
          className="btn-secondary w-full py-3"
        >
          Google Account
        </button>

        <p className="text-center text-sm text-zinc-500">
          Don't have an account?{" "}
          <Link to="/signup" className="font-bold text-brand-600 hover:underline">
            Sign Up
          </Link>
        </p>
      </motion.div>
    </section>
  );
}
