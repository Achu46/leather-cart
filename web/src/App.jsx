import { AnimatePresence } from "framer-motion";
import { Moon, ShoppingBag, Sun, Search, User, LogOut, BarChart3 } from "lucide-react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useCart } from "./state/CartContext";
import { useTheme } from "./state/ThemeContext";
import { useAuth } from "./state/AuthContext";
import { useBrand } from "./state/BrandContext";
import BrandLoader from "./components/BrandLoader";
import AnimatedPage from "./components/AnimatedPage";
import HomePage from "./pages/HomePage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrdersPage from "./pages/OrdersPage";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";
import SearchPage from "./pages/SearchPage";
import ProfilePage from "./pages/ProfilePage";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminProductsPage from "./pages/admin/AdminProductsPage";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import AdminBrandPage from "./pages/admin/AdminBrandPage";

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

// Admin panel wrapper — no shared header/footer, uses its own layout
function AdminPanel() {
  return (
    <AdminRoute>
      <AdminLayout />
    </AdminRoute>
  );
}

export default function App() {
  const { user, signOutUser, isAdmin } = useAuth();
  const { items } = useCart();
  const { theme, toggleTheme } = useTheme();
  const { logoUrl, storeName } = useBrand();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  // Admin routes get their own full-page layout without the main header
  const isAdminRoute = location.pathname.startsWith("/admin");
  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminPanel />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="brand" element={<AdminBrandPage />} />
        </Route>
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-mesh">
      <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 text-xl font-black tracking-tight">
              {logoUrl ? (
                <img src={logoUrl} alt="logo" className="h-8 w-8 rounded-xl object-cover" />
              ) : null}
              <span>
                {storeName ? (
                  storeName
                ) : (
                  <>Leather<span className="text-brand-600">Craft</span></>
                )}
              </span>
            </Link>

            {/* Global Search Bar */}
            <form onSubmit={handleSearch} className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Search premium leathers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 rounded-full bg-zinc-100 py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 dark:bg-zinc-900"
              />
            </form>
          </div>

          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/" className="hover:text-brand-600">
              Shop
            </Link>
            <Link to="/cart" className="relative hover:text-brand-600">
              <ShoppingBag className="h-4 w-4" />
              {items.length > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full px-1.5 text-[10px] text-white" style={{ background: "var(--color-primary)" }}>
                  {items.length}
                </span>
              )}
            </Link>
            
            {user && (
              <div className="flex items-center gap-4">
                {isAdmin ? (
                  <Link to="/admin" className="flex items-center gap-1 font-semibold" style={{ color: "var(--color-primary)" }}>
                    <BarChart3 className="h-4 w-4" />
                    <span>Admin ↗</span>
                  </Link>
                ) : (
                  <Link to="/profile" className="flex items-center gap-1 hover:text-brand-600">
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline">Profile</span>
                  </Link>
                )}
              </div>
            )}

            <button type="button" className="btn-secondary px-2 py-2" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {!user ? (
              <Link to="/signin" className="btn-primary">
                Login
              </Link>
            ) : (
              <button type="button" onClick={signOutUser} className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800" title="Logout">
                <LogOut className="h-4 w-4" />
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
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}
