import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/navbar/Navbar.jsx";
import {
  Home,
  ShoppingBag,
  Search,
  ArrowRight,
  ArrowLeft,
  Compass,
  X,
  MessageCircle,
  Mail,
  Phone,
} from "lucide-react";

/**
 * Displays a support modal with email and telephone contact options.
 * @param {Object} props - Modal properties.
 * @param {boolean} props.open - Whether the modal is visible.
 * @param {Function} props.onClose - Called when the modal is dismissed.
 * @returns {JSX.Element|null} The support modal, or `null` when it is closed.
 */
function HelpModal({ open, onClose }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => (document.body.style.overflow = "unset");
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]"
      />
      <div className="relative w-full max-w-[440px] bg-white rounded-[24px] shadow-2xl overflow-hidden animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-7 sm:p-8">
          <div className="w-12 h-12 rounded-2xl bg-neutral-900 text-white grid place-items-center mb-4">
            <MessageCircle className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold tracking-tight text-neutral-900">Need help?</h3>
          <p className="text-sm text-neutral-500 mt-1 leading-relaxed">
            Lost your way? Contact support or try searching for what you need.
          </p>

          <div className="mt-6 space-y-3">
            <a
              href="mailto:support@store.com"
              className="flex items-center gap-3 p-4 rounded-2xl border border-neutral-200 hover:border-neutral-900 hover:bg-neutral-50 transition group"
            >
              <span className="w-10 h-10 rounded-xl bg-white border border-neutral-200 grid place-items-center group-hover:border-neutral-900 transition">
                <Mail className="w-4 h-4" />
              </span>
              <div>
                <div className="text-sm font-semibold text-neutral-900">Email support</div>
                <div className="text-xs text-neutral-500">support@store.com</div>
              </div>
              <ArrowRight className="w-4 h-4 ml-auto text-neutral-400 group-hover:text-neutral-900 group-hover:translate-x-0.5 transition" />
            </a>

            <a
              href="tel:+919999999999"
              className="flex items-center gap-3 p-4 rounded-2xl border border-neutral-200 hover:border-neutral-900 hover:bg-neutral-50 transition group"
            >
              <span className="w-10 h-10 rounded-xl bg-white border border-neutral-200 grid place-items-center group-hover:border-neutral-900 transition">
                <Phone className="w-4 h-4" />
              </span>
              <div>
                <div className="text-sm font-semibold text-neutral-900">Call us</div>
                <div className="text-xs text-neutral-500">+91 99999 99999 • 9am–7pm IST</div>
              </div>
              <ArrowRight className="w-4 h-4 ml-auto text-neutral-400 group-hover:text-neutral-900 transition" />
            </a>
          </div>

          <button
            onClick={onClose}
            className="w-full mt-6 h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

const NotFound = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FCFCF9] flex flex-col">
        {/* subtle grid background */}
        <div className="flex-1 flex items-center justify-center px-5 sm:px-6 py-10 sm:py-16 relative overflow-hidden">
          {/* background decoration */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.04]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #111 1px, transparent 1px), linear-gradient(to bottom, #111 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
          <div className="absolute top-20 -right-20 w-[420px] h-[420px] bg-gradient-to-br from-violet-200 via-transparent to-transparent rounded-full blur-3xl opacity-60 pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-[420px] h-[420px] bg-gradient-to-tr from-amber-100 via-transparent to-transparent rounded-full blur-3xl opacity-60 pointer-events-none" />

          <div className="relative w-full max-w-[720px]">
            {/* card */}
            <div className="bg-white rounded-[32px] border border-neutral-200 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.08)] overflow-hidden">
              {/* top bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-neutral-900 via-neutral-700 to-neutral-300" />

              <div className="px-6 sm:px-10 py-10 sm:py-12 text-center">
                {/* badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold tracking-widest uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  Error 404
                </div>

                {/* 404 display */}
                <div className="mt-6 relative">
                  <h1 className="text-[84px] sm:text-[112px] font-black tracking-[-0.06em] leading-none text-neutral-900 select-none">
                    4<span className="inline-block text-transparent bg-clip-text bg-gradient-to-b from-neutral-900 to-neutral-400">0</span>4
                  </h1>
                  <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 -z-10 w-[220px] h-[120px] bg-gradient-to-r from-neutral-100 to-neutral-50 rounded-full blur-2xl" />
                </div>

                <h2 className="mt-2 text-[22px] sm:text-2xl font-bold tracking-tight text-neutral-900">
                  Page not found
                </h2>
                <p className="mt-3 text-[15px] leading-6 text-neutral-500 max-w-[420px] mx-auto">
                  The page you're looking for doesn't exist or may have been moved. Let's get you back on track.
                </p>

                {/* search */}
                <form onSubmit={handleSearch} className="mt-8 max-w-[440px] mx-auto">
                  <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 group-focus-within:text-neutral-900 transition" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search products, e.g. backpack, sneakers..."
                      className="w-full h-12 pl-11 pr-24 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
                    />
                    <button
                      type="submit"
                      className="absolute right-1.5 top-1.5 h-9 px-5 rounded-full bg-neutral-900 text-white text-sm font-semibold hover:bg-black transition"
                    >
                      Search
                    </button>
                  </div>
                  <p className="text-xs text-neutral-400 mt-2">Press Enter ↵ to search</p>
                </form>

                {/* actions */}
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    to="/"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-7 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black transition shadow-lg"
                  >
                    <Home className="w-4 h-4" />
                    Back to Home
                  </Link>
                  <Link
                    to="/shop"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-7 rounded-full bg-white border border-neutral-200 font-semibold text-sm hover:border-neutral-900 hover:bg-neutral-50 transition"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Continue Shopping
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* quick links */}
                <div className="mt-10 pt-8 border-t border-neutral-100">
                  <p className="text-xs font-semibold tracking-widest uppercase text-neutral-400 mb-3">
                    Or explore
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      { to: "/shop", label: "All Products" },
                      { to: "/cart", label: "Cart" },
                      { to: "/orders", label: "My Orders" },
                      { to: "/shop?cat=New", label: "New In" },
                    ].map((l) => (
                      <Link
                        key={l.label}
                        to={l.to}
                        className="px-4 py-2 rounded-full bg-neutral-50 border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-white hover:border-neutral-900 hover:text-neutral-900 transition"
                      >
                        {l.label}
                      </Link>
                    ))}
                    <button
                      onClick={() => setHelpOpen(true)}
                      className="px-4 py-2 rounded-full bg-neutral-50 border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-white hover:border-neutral-900 hover:text-neutral-900 transition"
                    >
                      Need help?
                    </button>
                  </div>
                </div>

                {/* footer meta */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-neutral-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" /> Error code: 404
                  </span>
                  <span className="w-1 h-1 rounded-full bg-neutral-300 hidden sm:block" />
                  <button
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-1 hover:text-neutral-700 transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Go back
                  </button>
                  <span className="w-1 h-1 rounded-full bg-neutral-300 hidden sm:block" />
                  <button onClick={() => setHelpOpen(true)} className="hover:text-neutral-700 transition underline decoration-dotted">
                    Contact support
                  </button>
                </div>
              </div>
            </div>

            {/* bottom note */}
            <p className="text-center text-xs text-neutral-400 mt-6">
              If you think this is a mistake, <button onClick={() => setHelpOpen(true)} className="underline hover:text-neutral-700">let us know</button>.
            </p>
          </div>
        </div>
      </main>

      {/* ── SINGLE MODAL ── */}
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <style>{`
        @keyframes slideUp { from { transform: translateY(12px); opacity:0 } to { transform: translateY(0); opacity:1 } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
      `}</style>
    </>
  );
};

export default NotFound;
