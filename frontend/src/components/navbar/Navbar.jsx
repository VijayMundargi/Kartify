import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, ShoppingBag, Menu, X, LogOut, Package, Settings } from "lucide-react";

export default function Navbar({ onSearch }) {
  const navigate = useNavigate();
  const location = useLocation();

  let token = null, user = null;
  try {
    token = localStorage.getItem("token");
    const raw = localStorage.getItem("user");
    user = raw ? JSON.parse(raw) : null;
  } catch {}

  const role = user?.role;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const profileRef = useRef(null);

  const doLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setLogoutOpen(false);
    navigate("/login");
  };

  useEffect(() => {
    const t = setTimeout(() => { if (onSearch) onSearch(search); }, 300);
    return () => clearTimeout(t);
  }, [search, onSearch]);

  useEffect(() => { setMobileOpen(false); setProfileOpen(false); }, [location.pathname]);

  useEffect(() => {
    const handler = (e) => { if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!logoutOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [logoutOpen]);

  const links = !token
    ? [{ to: "/", label: "Home" }, { to: "/shop", label: "Catalog" }]
    : role === "admin"
    ? [{ to: "/admin/dashboard", label: "Dashboard" }, { to: "/admin/products", label: "Products" }, { to: "/admin/orders", label: "Orders" }, { to: "/admin/customers", label: "Customers" }]
    : [{ to: "/", label: "Home" }, { to: "/shop", label: "Catalog" }, { to: "/cart", label: "Cart" }, { to: "/my-orders", label: "Orders" }];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <header className="fixed left-0 top-0 z-40 h-[64px] w-full border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="grid h-7 w-7 place-items-center rounded-md bg-gray-900 text-[12px] font-bold text-white">K</div>
            <span className="text-[14px] font-semibold tracking-tight text-gray-900">Kartify</span>
            {role === "admin" && <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">Admin</span>}
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((link) => (
              <Link key={link.to} to={link.to} className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${isActive(link.to) ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}>{link.label}</Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {role !== "admin" && (
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search catalog..." className="h-9 w-64 rounded-md border border-gray-300 bg-white pl-8 pr-3 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
              </div>
            )}
            {!token ? (
              <div className="flex items-center gap-2"><Link to="/login" className="inline-flex h-9 items-center rounded-md border border-gray-200 bg-white px-4 text-sm font-medium hover:bg-gray-50">Sign in</Link><Link to="/register" className="inline-flex h-9 items-center rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black">Sign up</Link></div>
            ) : (
              <div className="flex items-center gap-2">
                {role !== "admin" && <Link to="/cart" className="grid h-9 w-9 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"><ShoppingBag className="h-4 w-4" /></Link>}
                <div className="relative" ref={profileRef}>
                  <button onClick={() => setProfileOpen((v) => !v)} className="grid h-9 w-9 place-items-center rounded-md bg-gray-900 text-[12px] font-semibold text-white">{initial}</button>
                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-2 w-64 rounded-lg border border-gray-200 bg-white py-2 shadow-sm">
                      <div className="px-4 py-2.5"><p className="truncate text-[13px] font-medium text-gray-900">{user?.name || "Account"}</p><p className="truncate text-[11px] text-gray-500">{user?.email}</p><span className="mt-2 inline-flex rounded-md bg-gray-900 px-1.5 py-0.5 text-[10px] font-medium text-white">{role}</span></div>
                      <div className="my-2 h-px bg-gray-100" />
                      <Link to="/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50"><Settings className="h-4 w-4 text-gray-400" />Settings</Link>
                      {role === "customer" && <><Link to="/wishlist" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50"><Package className="h-4 w-4 text-gray-400" />Wishlist</Link><Link to="/my-orders" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50"><Package className="h-4 w-4 text-gray-400" />Orders</Link></>}
                      <button onClick={() => setLogoutOpen(true)} className="flex w-full items-center gap-2 px-4 py-2 text-[13px] text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Sign out</button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button onClick={() => setMobileOpen((v) => !v)} className="grid h-9 w-9 place-items-center rounded-md border border-gray-200 bg-white lg:hidden">{mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}</button>
        </div>

        {mobileOpen && (
          <div className="border-t border-gray-200 bg-white px-4 py-4 lg:hidden">
            {role !== "admin" && <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="h-10 w-full rounded-md border border-gray-300 bg-white pl-9 pr-3 text-sm" /></div>}
            <nav className="mt-4 grid gap-1">{links.map((link) => <Link key={link.to} to={link.to} className={`rounded-md px-3 py-2 text-[13px] font-medium ${isActive(link.to) ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"}`}>{link.label}</Link>)}</nav>
            <div className="mt-4 border-t border-gray-100 pt-4">
              {!token ? <div className="grid grid-cols-2 gap-2"><Link to="/login" className="rounded-md border border-gray-200 bg-white py-2 text-center text-sm font-medium">Sign in</Link><Link to="/register" className="rounded-md bg-gray-900 py-2 text-center text-sm font-medium text-white">Sign up</Link></div> : <div className="flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 p-3"><div className="grid h-8 w-8 place-items-center rounded-md bg-gray-900 text-[12px] font-semibold text-white">{initial}</div><div className="min-w-0 flex-1"><p className="truncate text-[12px] font-medium text-gray-900">{user?.name}</p><p className="truncate text-[11px] text-gray-500">{user?.email}</p></div><button onClick={() => setLogoutOpen(true)} className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white"><LogOut className="h-4 w-4" /></button></div>}
            </div>
          </div>
        )}
      </header>

      {logoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setLogoutOpen(false)} className="absolute inset-0 bg-black/50" />
          <div className="relative w-full max-w-sm rounded-lg border border-gray-200 bg-white p-6 shadow-xl">
            <div className="grid h-9 w-9 place-items-center rounded-md border border-red-200 bg-red-50"><LogOut className="h-4 w-4 text-red-600" /></div>
            <h3 className="mt-4 text-[14px] font-semibold text-gray-900">Sign out?</h3>
            <p className="mt-1 text-[12px] text-gray-500">You will need to sign in again to access your account.</p>
            <div className="mt-6 flex justify-end gap-2"><button onClick={() => setLogoutOpen(false)} className="h-9 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium hover:bg-gray-50">Cancel</button><button onClick={doLogout} className="h-9 rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black">Sign out</button></div>
          </div>
        </div>
      )}
    </>
  );
}
