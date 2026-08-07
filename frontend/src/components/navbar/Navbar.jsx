import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function Navbar({ onSearch }) {
  const navigate = useNavigate();
  const location = useLocation();

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const role = user?.role;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";

  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Live search, debounced
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onSearch) onSearch(search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, onSearch]);

  // Close mobile menu + profile dropdown on route change
  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLinkClass = (path) =>
    `text-sm font-medium px-3 py-2 rounded-lg transition-colors ${
      location.pathname === path
        ? "text-neutral-900 bg-neutral-100"
        : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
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
      className={`absolute top-full mt-2 w-48 bg-white rounded-lg border border-neutral-200 shadow-lg py-1 z-50 ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      <div className="px-4 py-2 border-b border-neutral-100">
        <p className="text-sm font-medium text-neutral-900 truncate">
          {user?.name || "Account"}
        </p>
        <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
      </div>
      <Link
        to="/profile"
        className="block px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
        onClick={() => setProfileOpen(false)}
      >
        Profile Settings
      </Link>

      {role === "customer" && (
  <Link
    to="/my-orders"
    className="block px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
    onClick={() => setProfileOpen(false)}
  >
    My Orders
  </Link>
)}
      <button
        onClick={handleLogout}
        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
      >
        Logout
      </button>
    </div>
  );

  return (
    <div className="fixed top-0 left-0 w-full bg-white/90 backdrop-blur-sm border-b border-neutral-200 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="text-xl font-semibold tracking-tight text-neutral-900 shrink-0 cursor-default">
          Kartify
        </div>

        {/* Desktop nav links */}
        <nav className="hidden lg:flex items-center gap-1">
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
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
              <input
                type="text"
                placeholder="Search products..."
                className="w-56 xl:w-72 pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-300 transition-colors"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {!token ? (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-sm font-medium px-4 py-2 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="text-sm font-medium px-4 py-2 rounded-lg bg-neutral-900 text-white hover:bg-neutral-700 transition-colors"
              >
                Register
              </Link>
            </div>
          ) : (
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="w-9 h-9 rounded-full bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center hover:bg-neutral-700 transition-colors"
                aria-label="Account menu"
                aria-expanded={profileOpen}
              >
                {initial}
              </button>
              {profileOpen && <ProfileMenu align="right" />}
            </div>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="lg:hidden p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 transition-colors"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      <div
        className={`lg:hidden overflow-hidden transition-[max-height] duration-300 ease-in-out ${
          mobileOpen ? "max-h-[32rem]" : "max-h-0"
        }`}
      >
        <div className="px-4 pb-4 border-t border-neutral-200">
          {role !== "admin" && (
            <div className="relative mt-4">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
              <input
                type="text"
                placeholder="Search products..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 transition-colors"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          <nav className="flex flex-col gap-1 mt-3">
            {links.map((link) => (
              <Link key={link.to} to={link.to} className={navLinkClass(link.to)}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-3 pt-3 border-t border-neutral-100">
            {!token ? (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  className="flex-1 text-center text-sm font-medium px-4 py-2 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="flex-1 text-center text-sm font-medium px-4 py-2 rounded-lg bg-neutral-900 text-white hover:bg-neutral-700 transition-colors"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                  {initial}
                </div>
                <div className="flex-1 flex flex-col gap-1">
                  <Link
                    to="/profile"
                    className="text-sm font-medium px-3 py-2 rounded-lg text-neutral-700 hover:bg-neutral-50 transition-colors"
                  >
                    Profile Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="text-left text-sm font-medium px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Navbar;