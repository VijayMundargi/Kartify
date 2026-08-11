import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";

import API from "../../api/axios.js";

const getSession = () => {
  if (typeof window === "undefined") {
    return { token: null, user: null };
  }

  try {
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    return {
      token,
      user: rawUser ? JSON.parse(rawUser) : null,
    };
  } catch {
    return {
      token: localStorage.getItem("token"),
      user: null,
    };
  }
};

function LogoutModal({ open, onClose, onConfirm }) {
  const confirmButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);
    const frame = requestAnimationFrame(() => confirmButtonRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-title"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
        aria-label="Close sign-out dialog"
      />

      <div className="navbar-modal relative w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20">
        <div className="px-6 py-6">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-200">
            <LogOut className="h-5 w-5" />
          </div>
          <h3
            id="logout-title"
            className="mt-4 text-lg font-semibold tracking-tight text-slate-950"
          >
            Sign out of Kartify?
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            You will need to sign in again to access your orders, wishlist, and
            account settings.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Stay signed in
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-600/15"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Navbar({ onSearch }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState(getSession);
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const profileRef = useRef(null);
  const mobileButtonRef = useRef(null);
  const onSearchRef = useRef(onSearch);
  onSearchRef.current = onSearch;

  const { token, user } = session;
  const role = user?.role;
  const isAdmin = role === "admin";
  const isCustomer = Boolean(token) && !isAdmin;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const refreshSession = useCallback(() => {
    setSession(getSession());
  }, []);

  const fetchCartCount = useCallback(async () => {
    if (!isCustomer) {
      setCartCount(0);
      return;
    }

    try {
      const { data } = await API.get("/cart");
      const items = Array.isArray(data.cart?.items) ? data.cart.items : [];
      setCartCount(
        items.reduce(
          (total, item) => total + Math.max(0, Number(item.quantity || 0)),
          0,
        ),
      );
    } catch {
      // The cart badge is non-critical. Protected pages handle auth failures.
      setCartCount(0);
    }
  }, [isCustomer]);

  useEffect(() => {
    window.addEventListener("storage", refreshSession);
    window.addEventListener("auth-changed", refreshSession);
    window.addEventListener("user-updated", refreshSession);

    return () => {
      window.removeEventListener("storage", refreshSession);
      window.removeEventListener("auth-changed", refreshSession);
      window.removeEventListener("user-updated", refreshSession);
    };
  }, [refreshSession]);

  useEffect(() => {
    fetchCartCount();
    window.addEventListener("cart-updated", fetchCartCount);
    return () => window.removeEventListener("cart-updated", fetchCartCount);
  }, [fetchCartCount]);

  useEffect(() => {
    if (!onSearchRef.current) return undefined;
    const timer = window.setTimeout(() => onSearchRef.current?.(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mobileOpen]);

  const links = !token
    ? [
        { to: "/", label: "Home" },
        { to: "/shop", label: "Catalog" },
      ]
    : isAdmin
      ? [
          { to: "/admin/dashboard", label: "Dashboard" },
          { to: "/admin/products", label: "Products" },
          { to: "/admin/orders", label: "Orders" },
          { to: "/admin/customers", label: "Customers" },
        ]
      : [
          { to: "/", label: "Home" },
          { to: "/shop", label: "Catalog" },
          { to: "/my-orders", label: "Orders" },
        ];

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();

    if (onSearch) {
      onSearch(query);
      if (location.pathname === "/") {
        document
          .getElementById("featured-products")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    sessionStorage.setItem("catalog-search", query);
    window.dispatchEvent(
      new CustomEvent("catalog-search", { detail: query }),
    );
    navigate("/shop");
    setMobileOpen(false);
  };

  const doLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setSession({ token: null, user: null });
    setCartCount(0);
    setLogoutOpen(false);
    setProfileOpen(false);
    setMobileOpen(false);
    window.dispatchEvent(new Event("auth-changed"));
    navigate("/login", { replace: true });
  };

  const openLogoutDialog = () => {
    setProfileOpen(false);
    setMobileOpen(false);
    setLogoutOpen(true);
  };

  return (
    <>
      <style>{`
        @keyframes navbar-dropdown-enter {
          from { opacity: 0; transform: translateY(-6px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes navbar-modal-enter {
          from { opacity: 0; transform: translateY(14px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .navbar-dropdown { animation: navbar-dropdown-enter .2s cubic-bezier(.22,1,.36,1) both; }
        .navbar-modal { animation: navbar-modal-enter .28s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .navbar-dropdown, .navbar-modal { animation: none !important; }
        }
      `}</style>

      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-slate-200/90 bg-white/95 shadow-sm shadow-slate-950/[0.02] backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus:outline-none focus:ring-4 focus:ring-slate-900/10"
            aria-label="Kartify home"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-950 text-xs font-bold text-white shadow-sm">
              K
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-slate-950">
              Kartify
            </span>
            {isAdmin && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700">
                Admin
              </span>
            )}
          </Link>

          <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  isActive(link.to)
                    ? "bg-slate-950 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto hidden items-center gap-2 lg:flex">
            {!isAdmin && (
              <form onSubmit={submitSearch} className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search catalog..."
                  className="h-10 w-56 rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:bg-white focus:w-64 focus:border-slate-900 focus:bg-white focus:ring-4 focus:ring-slate-900/10"
                  aria-label="Search catalog"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>
            )}

            {!token ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-10 items-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Create account
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {isCustomer && (
                  <Link
                    to="/cart"
                    className={`relative grid h-10 w-10 place-items-center rounded-xl border transition ${
                      isActive("/cart")
                        ? "border-slate-900 bg-slate-950 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                    aria-label={`Cart with ${cartCount} items`}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {cartCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                        {cartCount > 99 ? "99+" : cartCount}
                      </span>
                    )}
                  </Link>
                )}

                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setProfileOpen((open) => !open)}
                    className={`flex h-10 items-center gap-2 rounded-xl border pl-1.5 pr-2.5 transition ${
                      profileOpen
                        ? "border-slate-900 bg-slate-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                    aria-expanded={profileOpen}
                    aria-haspopup="menu"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-950 text-[11px] font-semibold text-white">
                      {initial}
                    </span>
                    <span className="hidden max-w-24 truncate text-xs font-semibold text-slate-700 xl:block">
                      {user?.name?.split(" ")?.[0] || "Account"}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition ${
                        profileOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {profileOpen && (
                    <div
                      className="navbar-dropdown absolute right-0 top-full mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-950/10"
                      role="menu"
                    >
                      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-sm font-semibold text-white">
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-950">
                              {user?.name || "Kartify account"}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {user?.email}
                            </p>
                          </div>
                        </div>
                        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <ShieldCheck className="h-3 w-3" />
                          {isAdmin ? "Administrator" : "Verified account"}
                        </span>
                      </div>

                      <div className="p-2">
                        <Link
                          to={isAdmin ? "/admin/dashboard" : "/profile"}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                          role="menuitem"
                        >
                          {isAdmin ? (
                            <LayoutDashboard className="h-4 w-4 text-slate-400" />
                          ) : (
                            <Settings className="h-4 w-4 text-slate-400" />
                          )}
                          {isAdmin ? "Admin dashboard" : "Account settings"}
                        </Link>

                        {isCustomer && (
                          <>
                            <Link
                              to="/wishlist"
                              onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                              role="menuitem"
                            >
                              <Heart className="h-4 w-4 text-slate-400" />
                              Wishlist
                            </Link>
                            <Link
                              to="/my-orders"
                              onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                              role="menuitem"
                            >
                              <Package className="h-4 w-4 text-slate-400" />
                              My orders
                            </Link>
                          </>
                        )}
                      </div>

                      <div className="border-t border-slate-100 p-2">
                        <button
                          type="button"
                          onClick={openLogoutDialog}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                          role="menuitem"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 lg:hidden">
            {isCustomer && (
              <Link
                to="/cart"
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600"
                aria-label={`Cart with ${cartCount} items`}
              >
                <ShoppingBag className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            )}

            <button
              ref={mobileButtonRef}
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 top-16 z-30 bg-slate-950/30 backdrop-blur-sm lg:hidden"
            aria-label="Close navigation"
          />

          <div className="navbar-dropdown fixed inset-x-0 top-16 z-40 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-slate-200 bg-white shadow-xl lg:hidden">
            <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
              {!isAdmin && (
                <form onSubmit={submitSearch} className="relative">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search catalog..."
                    className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-10 text-sm outline-none focus:border-slate-900 focus:bg-white focus:ring-4 focus:ring-slate-900/10"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </form>
              )}

              <nav className="mt-4 grid gap-1" aria-label="Mobile navigation">
                {links.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`rounded-xl px-3 py-3 text-sm font-semibold transition ${
                      isActive(link.to)
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-4 border-t border-slate-200 pt-4">
                {!token ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700"
                    >
                      <LogIn className="h-4 w-4" />
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-slate-950 text-sm font-semibold text-white"
                    >
                      Create account
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-3 p-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-sm font-semibold text-white">
                        {initial}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-950">
                          {user?.name || "Kartify account"}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {user?.email}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-white p-2">
                      <Link
                        to={isAdmin ? "/admin/dashboard" : "/profile"}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        {isAdmin ? (
                          <LayoutDashboard className="h-3.5 w-3.5" />
                        ) : (
                          <UserRound className="h-3.5 w-3.5" />
                        )}
                        {isAdmin ? "Dashboard" : "Account"}
                      </Link>
                      <button
                        type="button"
                        onClick={openLogoutDialog}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 text-xs font-semibold text-red-600"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <LogoutModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={doLogout}
      />
    </>
  );
}
