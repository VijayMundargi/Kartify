import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, ShoppingBag, Menu, X, LogOut, User as UserIcon, Package, Settings } from "lucide-react";

/**
 * Render the responsive navigation bar with authentication-aware links, search, account controls, and logout confirmation.
 * @param {Function} [onSearch] - Callback invoked with the search text after it settles.
 * @returns {JSX.Element} The navigation bar.
 */
function Navbar({ onSearch }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Safe parse - no crash if localStorage empty/corrupt
  let token = null, user = null;
  try {
    token = localStorage.getItem("token");
    const raw = localStorage.getItem("user");
    user = raw ? JSON.parse(raw) : null;
  } catch {}
  const role = user?.role;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";

  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);
  const profileRef = useRef(null);

  const doLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setLogoutModal(false);
    navigate("/login");
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (onSearch) onSearch(search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, onSearch]);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (logoutModal) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => { document.body.style.overflow = "unset"; };
  }, [logoutModal]);

  const navLinkClass = (path) =>
    `text-[14px] font-medium px-3.5 py-2 rounded-full transition-all ${
      location.pathname === path
        ? "text-white bg-neutral-900 shadow-sm"
        : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
    }`;

  const links = !token
    ? [
        { to: "/", label: "Home" },
        { to: "/shop", label: "Shop" },
      ]
    : role === "admin"
    ? [
        { to: "/admin/dashboard", label: "Dashboard" },
        { to: "/admin/products", label: "Products" },
        { to: "/admin/orders", label: "Orders" },
        { to: "/admin/customers", label: "Customers" },
        { to: "/admin/categories", label: "Categories" },
      ]
    : [
        { to: "/", label: "Home" },
        { to: "/shop", label: "Shop" },
        { to: "/cart", label: "Cart" },
        { to: "/checkout", label: "Checkout" },
      ];

  const ProfileMenu = ({ align = "right" }) => (
    <div
      className={`absolute top-full mt-3 w-56 bg-white rounded-2xl border border-neutral-200 shadow-xl py-2 z-50 overflow-hidden ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      <div className="px-4 py-3">
        <p className="text-sm font-semibold text-neutral-900 truncate">{user?.name || "Account"}</p>
        <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
        <span className="inline-flex mt-2 px-2 py-0.5 rounded-full bg-neutral-900 text-white text-[11px] font-bold tracking-widest uppercase">{role}</span>
      </div>
      <div className="h-px bg-neutral-100 my-1" />
      <Link to="/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition">
        <Settings className="w-4 h-4 text-neutral-400" /> Profile Settings
      </Link>
    

    {role === "customer" && (
  <Link
    to="/wishlist"
    onClick={() => setProfileOpen(false)}
    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition"
  >
    <span className="text-base">❤️</span>
    Wishlist
  </Link>
)}
      {role === "customer" && (
        <Link to="/my-orders" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition">
          <Package className="w-4 h-4 text-neutral-400" /> My Orders
        </Link>
      )}
      <button onClick={() => setLogoutModal(true)} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition">
        <LogOut className="w-4 h-4" /> Logout
      </button>
    </div>
  );

  return (
    <>
      <div className="fixed top-0 left-0 w-full bg-white/80 backdrop-blur-xl border-b border-neutral-200 z-40">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="#" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white grid place-items-center font-black tracking-tighter text-sm">K</div>
            <span className="text-[18px] font-bold tracking-tight text-neutral-900">Kartify<span className="font-light">.</span></span>
            {role === "admin" && <span className="hidden sm:inline-flex ml-1 px-2 py-0.5 rounded-full bg-amber-400 text-neutral-900 text-[11px] font-bold tracking-widest uppercase">Admin</span>}
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {links.map((link) => (
              <Link key={link.to} to={link.to} className={navLinkClass(link.to)}>
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="hidden lg:flex items-center gap-3">
            {role !== "admin" && (
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  className="w-56 xl:w-72 h-10 pl-10 pr-4 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            )}

            {!token ? (
              <div className="flex items-center gap-2">
                <Link to="/login" className="text-sm font-semibold px-4 py-2 rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition">
                  Login
                </Link>
                <Link to="/register" className="text-sm font-semibold px-5 py-2 rounded-full bg-neutral-900 text-white hover:bg-black transition shadow-sm">
                  Register
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {role !== "admin" && (
                  <Link to="/cart" className="relative w-10 h-10 rounded-full bg-neutral-50 border border-neutral-200 grid place-items-center hover:bg-white hover:border-neutral-900 transition">
                    <ShoppingBag className="w-4 h-4" />
                  </Link>
                )}
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setProfileOpen((v) => !v)}
                    className="w-10 h-10 rounded-full bg-neutral-900 text-white text-sm font-bold grid place-items-center hover:bg-black transition shadow-sm ring-2 ring-white"
                    aria-label="Account menu"
                    aria-expanded={profileOpen}
                  >
                    {initial}
                  </button>
                  {profileOpen && <ProfileMenu align="right" />}
                </div>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="lg:hidden w-10 h-10 rounded-full bg-neutral-50 border border-neutral-200 grid place-items-center hover:bg-white transition"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        <div className={`lg:hidden overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${mobileOpen ? "max-h-[28rem] border-t border-neutral-200" : "max-h-0"}`}>
          <div className="px-4 py-4 bg-white">
            {role !== "admin" && (
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  className="w-full h-11 pl-10 pr-4 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            )}

            <nav className="flex flex-col gap-1 mt-4">
              {links.map((link) => (
                <Link key={link.to} to={link.to} className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${location.pathname === link.to ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-50"}`}>
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-4 pt-4 border-t border-neutral-100">
              {!token ? (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" className="text-center text-sm font-semibold px-4 py-2.5 rounded-full border border-neutral-200 hover:bg-neutral-50">Login</Link>
                  <Link to="/register" className="text-center text-sm font-semibold px-4 py-2.5 rounded-full bg-neutral-900 text-white hover:bg-black">Register</Link>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <div className="w-10 h-10 rounded-full bg-neutral-900 text-white grid place-items-center font-bold shrink-0">{initial}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{user?.name}</p>
                    <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                  </div>
                  <button onClick={() => setLogoutModal(true)} className="w-9 h-9 rounded-full bg-white border grid place-items-center hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── SINGLE LOGOUT CONFIRM MODAL ── */}
      {logoutModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div onClick={() => setLogoutModal(false)} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-[400px] bg-white rounded-[24px] shadow-2xl p-6 sm:p-7 animate-[slideUp_0.3s_ease]">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 grid place-items-center mb-4">
              <LogOut className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-neutral-900">Log out?</h3>
            <p className="text-sm text-neutral-500 mt-1">You'll need to login again to access your account.</p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setLogoutModal(false)} className="flex-1 h-11 rounded-full border border-neutral-200 font-medium text-sm hover:bg-neutral-50">Cancel</button>
              <button onClick={doLogout} className="flex-1 h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black">Log out</button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes slideUp{from{transform:translateY(12px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </>
  );
}

export default Navbar;
