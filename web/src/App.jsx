import { AnimatePresence } from "framer-motion";
import { Moon, ShoppingBag, Sun } from "lucide-react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useCart } from "./state/CartContext";
import { useTheme } from "./state/ThemeContext";
import { useAuth } from "./state/AuthContext";
import BrandLoader from "./components/BrandLoader";
import HomePage from "./pages/HomePage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrdersPage from "./pages/OrdersPage";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import SignInPage from "./pages/SignInPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <BrandLoader label="Preparing your secure session..." fullPage />;
  if (!user) return <Navigate to="/signin" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <BrandLoader label="Verifying admin access..." fullPage />;
  if (!user) return <Navigate to="/signin" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, signOutUser, isAdmin } = useAuth();
  const { items } = useCart();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-mesh">
      <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-xl font-black tracking-tight">
            Leather<span className="text-brand-600">Craft</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/" className="hover:text-brand-600">
              Shop
            </Link>
            <Link to="/cart" className="relative hover:text-brand-600">
              <ShoppingBag className="h-4 w-4" />
              {items.length > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-brand-600 px-1.5 text-[10px] text-white">
                  {items.length}
                </span>
              )}
            </Link>
            {user && <Link to="/orders">Orders</Link>}
            {user && isAdmin && <Link to="/admin/orders">Admin</Link>}
            <button type="button" className="btn-secondary px-2 py-2" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {!user ? (
              <Link to="/signin" className="btn-primary">
                Login
              </Link>
            ) : (
              <button type="button" onClick={signOutUser} className="btn-secondary">
                Logout
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<HomePage />} />
            <Route path="/products/:id" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route
              path="/checkout"
              element={
                <ProtectedRoute>
                  <CheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <AdminRoute>
                  <AdminOrdersPage />
                </AdminRoute>
              }
            />
            <Route path="/signin" element={<SignInPage />} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}
