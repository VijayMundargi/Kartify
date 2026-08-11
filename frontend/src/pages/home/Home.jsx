import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronRight,
  Headphones,
  ClipboardCheck,
  CreditCard,
  Loader2,
  Minus,
  MousePointerClick,
  PackageCheck,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
} from "lucide-react";

import API from "../../api/axios.js";
import Navbar from "../../components/navbar/Navbar.jsx";

const PLACEHOLDER_IMAGE =
  "https://via.placeholder.com/800x600?text=No+Image";
const FEATURED_PRODUCT_LIMIT = 8;

const getLocalSession = () => {
  if (typeof window === "undefined") {
    return { isAuthenticated: false, user: null };
  }

  try {
    return {
      isAuthenticated: Boolean(localStorage.getItem("token")),
      user: JSON.parse(localStorage.getItem("user") || "null"),
    };
  } catch {
    return {
      isAuthenticated: Boolean(localStorage.getItem("token")),
      user: null,
    };
  }
};

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const getProductPrice = (product) => {
  const regularPrice = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);
  const hasDiscount = discountPrice > 0 && discountPrice < regularPrice;

  return {
    currentPrice: hasDiscount ? discountPrice : regularPrice,
    regularPrice,
    hasDiscount,
    discountPercent: hasDiscount
      ? Math.round(((regularPrice - discountPrice) / regularPrice) * 100)
      : 0,
  };
};

function Spinner({ dark = false }) {
  return (
    <Loader2
      className={`h-4 w-4 animate-spin ${dark ? "text-slate-900" : "text-white"}`}
      aria-hidden="true"
    />
  );
}

function Reveal({ children, className = "", delay = 0 }) {
  const elementRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={`kartify-reveal ${visible ? "is-visible" : ""} ${className}`}
      style={{ "--reveal-delay": `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function QuickViewModal({ product, open, onClose }) {
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setQuantity(1);
    setActiveImage(0);

    const handleEscape = (event) => {
      if (event.key === "Escape" && !adding) onClose();
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  if (!open || !product) return null;

  const stock = Number(product.stock || 0);
  const { currentPrice, regularPrice, hasDiscount, discountPercent } =
    getProductPrice(product);
  const selectedImage =
    product.images?.[activeImage]?.url ||
    product.images?.[0]?.url ||
    PLACEHOLDER_IMAGE;

  const handleAddToCart = async () => {
    if (!localStorage.getItem("token")) {
      toast.error("Please sign in to add products to your cart.");
      navigate("/login");
      return;
    }

    try {
      setAdding(true);
      const { data } = await API.post("/cart/add", {
        productId: product._id,
        quantity,
      });
      toast.success(data.message || "Added to cart");
      onClose();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to add to cart.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        onClick={adding ? undefined : onClose}
        className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
        aria-label="Close product preview"
      />

      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={adding}
          className="absolute right-4 top-4 z-20 grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex-1 overflow-y-auto">
          <div className="grid lg:grid-cols-2">
            <div className="border-b border-slate-200 bg-slate-50 p-5 lg:border-b-0 lg:border-r lg:p-6">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img
                  src={selectedImage}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </div>

              {product.images?.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {product.images.slice(0, 6).map((image, index) => (
                    <button
                      key={image.public_id || image.url || index}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                        activeImage === index
                          ? "border-slate-900"
                          : "border-transparent ring-1 ring-slate-200 hover:ring-slate-400"
                      }`}
                      aria-label={`View image ${index + 1}`}
                    >
                      <img
                        src={image.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 lg:p-8">
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {product.category || "General"}
                </p>
                {hasDiscount && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    {discountPercent}% off
                  </span>
                )}
              </div>

              <h2
                id="quick-view-title"
                className="mt-2 pr-10 text-xl font-semibold leading-tight text-slate-950"
              >
                {product.name}
              </h2>

              <div className="mt-2 flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-semibold text-slate-700">
                    {Number(product.rating || 0).toFixed(1)}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {Number(product.count || 0)} reviews
                </span>
                <span className="text-slate-300">•</span>
                <span
                  className={`text-[11px] font-medium ${
                    stock > 0 ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {stock > 0 ? `${stock} units available` : "Out of stock"}
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-slate-950">
                  {formatPrice(currentPrice)}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatPrice(regularPrice)}
                  </span>
                )}
              </div>

              <p className="mt-5 text-sm leading-6 text-slate-600">
                {product.description ||
                  "A dependable product selected for quality, value, and everyday business use."}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <ReceiptText className="h-4 w-4 text-slate-400" />
                  GST invoice
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-slate-400" />
                  Secure checkout
                </div>
                <div className="flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-slate-400" />
                  Quality checked
                </div>
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-slate-400" />
                  Order support
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-700">Quantity</span>
                <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.max(1, current - 1))
                    }
                    disabled={quantity <= 1}
                    className="grid h-9 w-9 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-xs font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.min(stock, current + 1))
                    }
                    disabled={stock === 0 || quantity >= stock}
                    className="grid h-9 w-9 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Link
                  to={`/product/${product._id}`}
                  onClick={onClose}
                  className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950"
                >
                  Full details
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={stock === 0 || adding}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {adding ? <Spinner /> : <ShoppingBag className="h-4 w-4" />}
                {adding
                  ? "Adding to cart"
                  : stock > 0
                    ? `Add to cart • ${formatPrice(currentPrice * quantity)}`
                    : "Out of stock"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, onQuickView }) {
  const { currentPrice, regularPrice, hasDiscount, discountPercent } =
    getProductPrice(product);

  return (
    <article
      onClick={() => onQuickView(product)}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
        <img
          src={product.images?.[0]?.url || PLACEHOLDER_IMAGE}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.stock === 0 && (
            <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white shadow-sm">
              Out of stock
            </span>
          )}
          {product.stock > 0 && product.stock < 10 && (
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 shadow-sm">
              {product.stock} left
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 shadow-sm">
              {discountPercent}% off
            </span>
          )}
        </div>

        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            className="h-9 w-full rounded-lg bg-white/95 text-xs font-semibold text-slate-900 shadow-lg backdrop-blur"
          >
            Quick view
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {product.category || "General"}
        </p>
        <h3 className="mt-1.5 line-clamp-1 text-sm font-semibold text-slate-900">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
          {product.description || "Business-ready product from Kartify."}
        </p>

        <div className="mt-3 flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-semibold text-slate-700">
            {Number(product.rating || 0).toFixed(1)}
          </span>
          <span className="text-[11px] text-slate-400">
            ({Number(product.count || 0)})
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between pt-4">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-semibold text-slate-950">
              {formatPrice(currentPrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">
                {formatPrice(regularPrice)}
              </span>
            )}
          </div>
          <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
        </div>
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className="h-[330px] animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-20 rounded bg-slate-100" />
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="kartify-feature-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="kartify-feature-icon grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-white">
        <Icon className="h-4.5 w-4.5" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-950">{title}</h3>
      <p className="mt-1.5 text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}

function ErrorState({ onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center shadow-sm">
      <p className="text-sm font-semibold text-red-800">Catalog unavailable</p>
      <p className="mt-1 text-xs text-red-600">
        We could not load the products. Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
      >
        Try again
      </button>
    </div>
  );
}

function EmptyState({ search, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-slate-50 text-slate-400 ring-1 ring-inset ring-slate-200">
        <Search className="h-5 w-5" />
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-950">No products found</p>
      <p className="mt-1 text-xs text-slate-500">
        {search ? `No results for “${search}”.` : "The catalog is currently empty."}
      </p>
      {search && (
        <button
          type="button"
          onClick={onClear}
          className="mt-4 h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Clear search
        </button>
      )}
    </div>
  );
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [session, setSession] = useState(getLocalSession);

  useEffect(() => {
    const refreshSession = () => setSession(getLocalSession());

    window.addEventListener("storage", refreshSession);
    window.addEventListener("user-updated", refreshSession);
    window.addEventListener("auth-changed", refreshSession);

    return () => {
      window.removeEventListener("storage", refreshSession);
      window.removeEventListener("user-updated", refreshSession);
      window.removeEventListener("auth-changed", refreshSession);
    };
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300,
    );
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");
        const { data } = await API.get("/product/product", {
          params: debouncedSearch ? { search: debouncedSearch } : {},
          signal: controller.signal,
        });
        setProducts(Array.isArray(data.product) ? data.product : []);
      } catch (requestError) {
        if (
          requestError?.name !== "CanceledError" &&
          requestError?.code !== "ERR_CANCELED"
        ) {
          setError("Unable to load the catalog.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, [debouncedSearch, retryCount]);

  const handleRetry = useCallback(
    () => setRetryCount((current) => current + 1),
    [],
  );

  const closeQuickView = useCallback(() => {
    setSelectedProduct(null);
  }, []);

  const handleSearch = (value) => setSearch(value);
  const firstName = session.user?.name?.trim()?.split(/\s+/)[0] || "there";

  const categories = useMemo(() => {
    const unique = new Set(
      products.map((product) => product.category).filter(Boolean),
    );
    return Array.from(unique).slice(0, 6);
  }, [products]);

  const featuredProducts = useMemo(
    () => products.slice(0, FEATURED_PRODUCT_LIMIT),
    [products],
  );

  const catalogMetrics = useMemo(() => {
    const inStock = products.filter((product) => Number(product.stock) > 0).length;
    const reviewed = products.filter((product) => Number(product.count) > 0).length;
    return {
      products: products.length,
      inStock,
      categories: new Set(
        products.map((product) => product.category).filter(Boolean),
      ).size,
      reviewed,
    };
  }, [products]);

  return (
    <>
      <style>{`
        @keyframes kartify-fade-up {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes kartify-fade-left {
          from { opacity: 0; transform: translateX(28px) scale(.98); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes kartify-float {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -14px, 0); }
        }
        @keyframes kartify-drift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-24px, 18px, 0) scale(1.08); }
        }
        @keyframes kartify-pulse-ring {
          0%, 100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, .28); }
          50% { box-shadow: 0 0 0 9px rgba(52, 211, 153, 0); }
        }
        @keyframes kartify-shimmer {
          from { transform: translateX(-140%) skewX(-18deg); }
          to { transform: translateX(340%) skewX(-18deg); }
        }
        .kartify-hero-copy { animation: kartify-fade-up .75s cubic-bezier(.22,1,.36,1) both; }
        .kartify-hero-panel { animation: kartify-fade-left .85s .14s cubic-bezier(.22,1,.36,1) both, kartify-float 6s 1.1s ease-in-out infinite; }
        .kartify-blob-one { animation: kartify-drift 11s ease-in-out infinite; }
        .kartify-blob-two { animation: kartify-drift 14s 1.5s ease-in-out infinite reverse; }
        .kartify-live-dot { animation: kartify-pulse-ring 2s ease-in-out infinite; }
        .kartify-shine { position: relative; overflow: hidden; }
        .kartify-shine::after {
          content: "";
          position: absolute;
          inset: -30% auto -30% -35%;
          width: 18%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.18), transparent);
          animation: kartify-shimmer 5.5s 1.8s ease-in-out infinite;
          pointer-events: none;
        }
        .kartify-reveal {
          opacity: 0;
          transform: translateY(28px);
          transition: opacity .7s var(--reveal-delay) cubic-bezier(.22,1,.36,1), transform .7s var(--reveal-delay) cubic-bezier(.22,1,.36,1);
        }
        .kartify-reveal.is-visible { opacity: 1; transform: translateY(0); }
        .kartify-feature-card { transition: transform .3s ease, box-shadow .3s ease, border-color .3s ease; }
        .kartify-feature-card:hover { transform: translateY(-6px); border-color: #cbd5e1; box-shadow: 0 18px 35px -22px rgba(15,23,42,.35); }
        .kartify-feature-icon { transition: transform .3s ease, background-color .3s ease; }
        .kartify-feature-card:hover .kartify-feature-icon { transform: rotate(-4deg) scale(1.08); background-color: #4f46e5; }
        .kartify-step-line { background-size: 200% 100%; animation: kartify-step-flow 4s linear infinite; }
        @keyframes kartify-step-flow { to { background-position: -200% 0; } }
        @media (prefers-reduced-motion: reduce) {
          .kartify-hero-copy, .kartify-hero-panel, .kartify-blob-one, .kartify-blob-two,
          .kartify-live-dot, .kartify-shine::after, .kartify-step-line { animation: none !important; }
          .kartify-reveal { opacity: 1; transform: none; transition: none; }
          .kartify-feature-card, .kartify-feature-icon { transition: none; }
        }
      `}</style>

      <Navbar onSearch={handleSearch} />

      <main className="min-h-screen bg-slate-50 pt-16">
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 opacity-50">
            <div className="kartify-blob-one absolute -right-24 -top-36 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="kartify-blob-two absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
            />
          </div>

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
            <div className="kartify-hero-copy">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Kartify business commerce
              </div>

              <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-[56px]">
                Smarter purchasing for modern businesses.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
                Discover quality products, transparent pricing, secure checkout, and GST-ready invoices—all through one dependable purchasing experience.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/shop"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-slate-950 shadow-lg transition hover:bg-slate-100"
                >
                  Explore catalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#featured-products"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
                >
                  View featured products
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-300">
                {["Secure payments", "GST-ready invoices", "Verified reviews"].map(
                  (item) => (
                    <span key={item} className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      {item}
                    </span>
                  ),
                )}
              </div>
            </div>

            <div className="kartify-hero-panel relative">
              <div className="kartify-shine rounded-3xl border border-white/15 bg-white/[0.07] p-3 shadow-2xl backdrop-blur-xl">
                <div className="rounded-2xl border border-white/10 bg-white p-5 text-slate-950 shadow-xl sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        <span className="kartify-live-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Live catalog overview
                      </p>
                      <p className="mt-1 text-lg font-semibold">Purchasing workspace</p>
                    </div>
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-white">
                      <Building2 className="h-4.5 w-4.5" />
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {[
                      ["Products", catalogMetrics.products, Boxes],
                      ["In stock", catalogMetrics.inStock, PackageCheck],
                      ["Categories", catalogMetrics.categories, Building2],
                      ["Reviewed", catalogMetrics.reviewed, BadgeCheck],
                    ].map(([label, value, Icon]) => (
                      <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <Icon className="h-4 w-4 text-slate-400" />
                        <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                          {loading ? "—" : value}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">{label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 rounded-xl bg-slate-950 p-4 text-white">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold">Ready to place an order?</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Browse the complete Kartify catalog.
                        </p>
                      </div>
                      <Link
                        to="/shop"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-slate-950 transition hover:bg-slate-100"
                        aria-label="Open catalog"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-slate-200 px-4 sm:px-6 md:grid-cols-4 md:divide-y-0 lg:px-8">
            {[
              [ShieldCheck, "Secure checkout", "Protected transactions"],
              [ReceiptText, "Business invoices", "Clear order documentation"],
              [Truck, "Order tracking", "Visibility after checkout"],
              [Headphones, "Customer support", "Help when you need it"],
            ].map(([Icon, title, description]) => (
              <div key={title} className="flex items-center gap-3 px-3 py-5 sm:px-5">
                <Icon className="h-5 w-5 shrink-0 text-slate-500" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">{title}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Product discovery
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                Find the right product, faster
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Search by product name, SKU, or category. Results update automatically as you type.
              </p>
            </div>

            <div className="w-full lg:w-[420px]">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search products, SKU, category..."
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => handleSearch("")}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                {debouncedSearch
                  ? `Showing results for “${debouncedSearch}”`
                  : "Search updates after 300 milliseconds"}
              </p>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleSearch(category)}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-slate-400 hover:text-slate-950"
                >
                  {category}
                </button>
              ))}
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  className="h-9 rounded-lg px-3 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Clear filter
                </button>
              )}
            </div>
          )}
        </section>

        <section id="featured-products" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Curated catalog
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                  {debouncedSearch ? `Results for “${debouncedSearch}”` : "Featured products"}
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  {loading ? "Loading catalog..." : `${products.length} products available`}
                </p>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950"
              >
                View full catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {error && <ErrorState onRetry={handleRetry} />}

            {loading && !error && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: FEATURED_PRODUCT_LIMIT }).map((_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
            )}

            {!loading && !error &&
              (featuredProducts.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {featuredProducts.map((product, index) => (
                    <Reveal key={product._id} delay={(index % 4) * 70} className="h-full">
                      <ProductCard
                        product={product}
                        onQuickView={setSelectedProduct}
                      />
                    </Reveal>
                  ))}
                </div>
              ) : (
                <EmptyState
                  search={debouncedSearch}
                  onClear={() => handleSearch("")}
                />
              ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Built for dependable commerce
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              Everything needed for a confident purchase
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Kartify combines product discovery, secure ordering, and account tools in one clear purchasing workflow.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal delay={0}>
              <FeatureCard
                icon={Search}
                title="Fast product discovery"
                description="Search the catalog by name, category, description, or SKU without leaving the page."
              />
            </Reveal>
            <Reveal delay={80}>
              <FeatureCard
                icon={BadgeCheck}
                title="Verified reviews"
                description="Product reviews are limited to customers with completed and delivered purchases."
              />
            </Reveal>
            <Reveal delay={160}>
              <FeatureCard
                icon={ReceiptText}
                title="Clear documentation"
                description="Receive professional order confirmations and downloadable invoice documents."
              />
            </Reveal>
            <Reveal delay={240}>
              <FeatureCard
                icon={ShieldCheck}
                title="Account security"
                description="Protected account actions and email verification help secure sensitive changes."
              />
            </Reveal>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                A simple purchasing workflow
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                From discovery to delivery
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                A focused commerce experience designed to keep every stage of your order clear and manageable.
              </p>
            </Reveal>

            <div className="relative mt-10 grid gap-5 md:grid-cols-3">
              <div className="kartify-step-line absolute left-[16.6%] right-[16.6%] top-7 hidden h-px bg-[linear-gradient(90deg,#cbd5e1_0%,#4f46e5_50%,#cbd5e1_100%)] md:block" />
              {[
                {
                  number: "01",
                  icon: MousePointerClick,
                  title: "Discover and compare",
                  description: "Search products, compare pricing, check stock, and review verified customer feedback.",
                },
                {
                  number: "02",
                  icon: CreditCard,
                  title: "Order securely",
                  description: "Choose the required quantity and complete checkout through a protected payment flow.",
                },
                {
                  number: "03",
                  icon: ClipboardCheck,
                  title: "Track and manage",
                  description: "Follow order progress, access invoices, and manage account activity from one place.",
                },
              ].map((step, index) => (
                <Reveal key={step.number} delay={index * 110}>
                  <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:bg-white hover:shadow-lg hover:shadow-slate-200/50">
                    <div className="relative z-10 mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
                      {React.createElement(step.icon, { className: "h-5 w-5" })}
                    </div>
                    <span className="mt-5 inline-block text-[10px] font-bold tracking-[0.16em] text-indigo-600">
                      STEP {step.number}
                    </span>
                    <h3 className="mt-2 text-sm font-semibold text-slate-950">{step.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-500">{step.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between lg:px-12 lg:py-12">
            <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="relative max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Kartify purchasing experience
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                {session.isAuthenticated
                  ? `Welcome back, ${firstName}. Ready for your next order?`
                  : "Ready to simplify your next order?"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {session.isAuthenticated
                  ? "Continue shopping, review your purchases, and manage current orders from your Kartify account."
                  : "Explore the complete catalog, compare products, save favourites, and manage every order from your account."}
              </p>
            </div>
            <div className="relative mt-6 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:pl-8">
              <Link
                to="/shop"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
              >
                Browse products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={session.isAuthenticated ? "/my-orders" : "/register"}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {session.isAuthenticated ? "View my orders" : "Create account"}
                {session.isAuthenticated && <ArrowUpRight className="h-4 w-4" />}
              </Link>
            </div>
            </div>
          </Reveal>
        </section>
      </main>

      <QuickViewModal
        product={selectedProduct}
        open={Boolean(selectedProduct)}
        onClose={closeQuickView}
      />
    </>
  );
}
