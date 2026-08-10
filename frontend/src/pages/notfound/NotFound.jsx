import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/navbar/Navbar.jsx";
import { Home, ShoppingBag, Search, ArrowRight, ArrowLeft, X, Mail, Phone } from "lucide-react";

function HelpModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/50" />
      <div className="relative w-full max-w-sm rounded-lg border border-gray-200 bg-white shadow-xl">
        <button onClick={onClose} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"><X className="h-4 w-4" /></button>
        <div className="p-6">
          <div className="grid h-9 w-9 place-items-center rounded-md bg-gray-900 text-white">?</div>
          <h3 className="mt-4 text-[14px] font-semibold text-gray-900">Need assistance?</h3>
          <p className="mt-1 text-[12px] leading-5 text-gray-500">Contact our business support team.</p>
          <div className="mt-5 space-y-2">
            <a href="mailto:support@kartify.com" className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2.5 text-[12px] font-medium text-gray-700 hover:border-gray-900"><span className="flex items-center gap-2"><Mail className="h-4 w-4" />support@kartify.com</span><ArrowRight className="h-3.5 w-3.5" /></a>
            <a href="tel:+919999999999" className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2.5 text-[12px] font-medium text-gray-700 hover:border-gray-900"><span className="flex items-center gap-2"><Phone className="h-4 w-4" />+91 99999 99999</span><span className="text-[11px] text-gray-500">9am-7pm IST</span></a>
          </div>
          <button onClick={onClose} className="mt-5 h-9 w-full rounded-md bg-gray-900 text-sm font-medium text-white hover:bg-black">Close</button>
        </div>
      </div>
    </div>
  );
}

export default function NotFound() {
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
      <main className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-16">
          <div className="w-full rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-200 px-8 py-6 text-center">
              <div className="mx-auto inline-flex rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-600">Error 404 • Page not found</div>
              <h1 className="mt-4 text-[64px] font-semibold leading-none tracking-tight text-gray-900">404</h1>
              <h2 className="mt-2 text-[16px] font-semibold text-gray-900">Page not found</h2>
              <p className="mx-auto mt-2 max-w-sm text-[12px] leading-5 text-gray-500">The page you are looking for does not exist or has been moved. Search catalog or return to dashboard.</p>

              <form onSubmit={handleSearch} className="mx-auto mt-6 max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, orders..." className="h-10 w-full rounded-md border border-gray-300 bg-white pl-9 pr-20 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
                  <button type="submit" className="absolute right-1 top-1 h-8 rounded-md bg-gray-900 px-3 text-xs font-medium text-white hover:bg-black">Search</button>
                </div>
              </form>

              <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                <Link to="/" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black"><Home className="h-4 w-4" />Home</Link>
                <Link to="/shop" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium hover:bg-gray-50"><ShoppingBag className="h-4 w-4" />Browse catalog<ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>

            <div className="px-8 py-4">
              <p className="text-center text-[11px] font-medium uppercase tracking-wide text-gray-500">Quick links</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Link to="/shop" className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-medium text-gray-600 hover:border-gray-900 hover:text-gray-900">Catalog</Link>
                <Link to="/cart" className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-medium text-gray-600 hover:border-gray-900 hover:text-gray-900">Cart</Link>
                <Link to="/my-orders" className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-medium text-gray-600 hover:border-gray-900 hover:text-gray-900">Orders</Link>
                <button onClick={() => setHelpOpen(true)} className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-medium text-gray-600 hover:border-gray-900 hover:text-gray-900">Support</button>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-[11px] text-gray-500">
                <span>Error code: 404</span><span className="h-1 w-1 rounded-full bg-gray-300" /><button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 hover:text-gray-700"><ArrowLeft className="h-3 w-3" />Go back</button><span className="h-1 w-1 rounded-full bg-gray-300" /><button onClick={() => setHelpOpen(true)} className="underline">Contact support</button>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-[11px] text-gray-500">If this is unexpected, contact support with URL and timestamp.</p>
        </div>
      </main>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
