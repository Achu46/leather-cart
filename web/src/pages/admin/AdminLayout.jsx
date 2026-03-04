import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingCart, Palette, LogOut, ChevronRight } from "lucide-react";
import { useAuth } from "../../state/AuthContext";
import { useBrand } from "../../state/BrandContext";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/brand", label: "Brand & Theme", icon: Palette }
];

export default function AdminLayout() {
  const { user, signOutUser } = useAuth();
  const { logoUrl, storeName } = useBrand();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOutUser();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100 md:flex-row">
      {/* Sidebar / Top Nav */}
      <aside className="sticky top-0 z-50 flex flex-col border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-xl md:w-64 md:border-b-0 md:border-r">
        {/* Brand */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 md:justify-start md:px-6 md:py-5">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="h-9 w-9 rounded-xl object-cover" />
              ) : (
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white"
                  style={{ background: "var(--color-primary)" }}
                >
                  {(storeName || "LC")[0]}
                </div>
              )}
              <div>
                <p className="text-sm font-black tracking-tight">{storeName || "LeatherCraft"}</p>
                <p className="text-[10px] text-zinc-500">Admin Panel</p>
              </div>
            </div>

            {/* Mobile User/Logout button - hidden on desktop */}
            <div className="md:hidden">
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="rounded-lg bg-zinc-800 p-2 text-zinc-400 transition hover:bg-zinc-700 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
        </div>

        {/* Nav */}
        <nav className="flex overflow-x-auto px-3 py-3 md:flex-1 md:flex-col md:space-y-1 md:py-4 scrollbar-hide">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition md:gap-3 md:py-2.5 ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="md:flex-1">{label}</span>
                  {isActive && <ChevronRight className="hidden h-3 w-3 opacity-60 md:block" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User - Hidden on mobile, shown on desktop */}
        <div className="hidden border-t border-zinc-800 px-4 py-4 md:block">
          <div className="flex items-center gap-3 rounded-xl p-2">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full object-cover" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-xs font-bold">
                {user?.email?.[0]?.toUpperCase() || "A"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{user?.displayName || "Admin"}</p>
              <p className="truncate text-[10px] text-zinc-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <main className="flex-1 overflow-x-hidden overflow-y-auto">
        <div className="min-h-screen bg-zinc-950 p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
