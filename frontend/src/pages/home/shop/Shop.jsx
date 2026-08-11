import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  Boxes,
  ChevronDown,
  Heart,
  Minus,
  PackageCheck,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  X,
} from "lucide-react";

import Navbar from "../../../components/navbar/Navbar.jsx";
import API from "../../../api/axios.js";
import { useWishlist } from "../wishlist/WishlistContext.jsx";
import ProductReviews from "../review/ProductReviews.jsx";
import Pagination from "./Pagination.jsx";

const PLACEHOLDER_IMAGE =
  "https://via.placeholder.com/800x600?text=No+Image";
const PRODUCTS_PER_PAGE = 12;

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

function LoadingSpinner({ dark = false }) {
  return (
    <span
      className={`h-4 w-4 animate-spin rounded-full border-2 ${
        dark
          ? "border-slate-300 border-t-slate-900"
          : "border-white/30 border-t-white"
      }`}
      aria-hidden="true"
    />
  );
}

function ProductCard({ product, onQuickView }) {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const wishlisted = isWishlisted(product?._id);
  const { currentPrice, regularPrice, hasDiscount, discountPercent } =
    getProductPrice(product);

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!localStorage.getItem("token")) {
      toast.error("Please sign in to manage your wishlist.");
      navigate("/login");
      return;
    }

    if (!product?._id || wishlistLoading) return;

    try {
      setWishlistLoading(true);
      const result = await toggleWishlist(product._id);
      toast.success(result ? "Saved to wishlist" : "Removed from wishlist");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update your wishlist.",
      );
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <article
      onClick={() => onQuickView(product)}
      className="catalog-card group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
        <img
          src={product.images?.[0]?.url || PLACEHOLDER_IMAGE}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
        <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="flex h-9 items-center justify-center rounded-lg bg-white/95 text-xs font-semibold text-slate-900 shadow-lg backdrop-blur">
            View product details
          </span>
        </div>

        <div className="absolute left-0 top-0 flex w-full items-start justify-between p-2.5">
          <div className="flex flex-wrap gap-1.5">
            {product.stock === 0 && (
              <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white shadow-sm">
                Out of stock
              </span>
            )}
            {product.stock > 0 && product.stock < 10 && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 shadow-sm">
                Only {product.stock} left
              </span>
            )}
            {hasDiscount && (
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 shadow-sm">
                {discountPercent}% off
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistLoading}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:opacity-50"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            {wishlistLoading ? (
              <LoadingSpinner dark />
            ) : (
              <Heart
                className={`h-4 w-4 ${
                  wishlisted ? "fill-slate-900 text-slate-900" : ""
                }`}
              />
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          {product.category || "General"}
        </p>
        <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-slate-900">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
          {product.description || "Business-grade product from Kartify."}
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
          <div>
            <div className="flex items-baseline gap-1.5">
              <p className="text-base font-semibold text-slate-950">
                {formatPrice(currentPrice)}
              </p>
              {hasDiscount && (
                <p className="text-xs text-slate-400 line-through">
                  {formatPrice(regularPrice)}
                </p>
              )}
            </div>
            <p
              className={`mt-0.5 text-[11px] ${
                product.stock > 0 ? "text-slate-500" : "text-red-600"
              }`}
            >
              {product.stock > 0
                ? `${product.stock} in stock`
                : "Currently unavailable"}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 transition group-hover:text-slate-900">
            Quick view →
          </span>
        </div>
      </div>
    </article>
  );
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="h-[330px] animate-pulse rounded-xl border border-slate-200 bg-white"
        >
          <div className="aspect-[4/3] bg-slate-100" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-20 rounded bg-slate-100" />
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-2/3 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [searchQuery, setSearchQuery] = useState(() => {
    const pendingSearch = sessionStorage.getItem("catalog-search") || "";
    sessionStorage.removeItem("catalog-search");
    return pendingSearch;
  });
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);
  const [wishlistLoadingModal, setWishlistLoadingModal] = useState(false);

  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();
  const closeButtonRef = useRef(null);
  const modalRef = useRef(null);
  const catalogRef = useRef(null);

  useEffect(() => {
    const handleCatalogSearch = (event) => {
      setSearchQuery(String(event.detail || ""));
    };

    window.addEventListener("catalog-search", handleCatalogSearch);
    return () =>
      window.removeEventListener("catalog-search", handleCatalogSearch);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        const { data } = await API.get("/product/product", {
          signal: controller.signal,
        });
        setProducts(Array.isArray(data.product) ? data.product : []);
      } catch (error) {
        if (error?.name !== "CanceledError" && error?.code !== "ERR_CANCELED") {
          toast.error(
            error?.response?.data?.message || "Failed to load products.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedProduct) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocusedElement = document.activeElement;
    document.body.style.overflow = "hidden";
    setQuantity(1);
    setActiveImage(0);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSelectedProduct(null);
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = modalRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );

      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const frame = requestAnimationFrame(() => closeButtonRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedElement?.focus?.();
    };
  }, [selectedProduct]);

  const categories = useMemo(() => {
    const uniqueCategories = new Set(
      products.map((product) => product.category).filter(Boolean),
    );
    return ["All", ...Array.from(uniqueCategories)];
  }, [products]);

  const catalogStats = useMemo(
    () => ({
      total: products.length,
      inStock: products.filter((product) => Number(product.stock) > 0).length,
      discounted: products.filter(
        (product) => getProductPrice(product).hasDiscount,
      ).length,
      reviewed: products.filter((product) => Number(product.count) > 0).length,
    }),
    [products],
  );

  const filteredAndSortedProducts = useMemo(() => {
    let result = [...products];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter((product) =>
        [product.name, product.description, product.sku, product.category]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query)),
      );
    }

    if (selectedCategory !== "All") {
      result = result.filter(
        (product) => product.category === selectedCategory,
      );
    }

    if (sortBy === "price-low") {
      result.sort(
        (a, b) => getProductPrice(a).currentPrice - getProductPrice(b).currentPrice,
      );
    }

    if (sortBy === "price-high") {
      result.sort(
        (a, b) => getProductPrice(b).currentPrice - getProductPrice(a).currentPrice,
      );
    }

    if (sortBy === "name") {
      result.sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || "")),
      );
    }

    if (sortBy === "rating") {
      result.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }

    return result;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedProducts.length / PRODUCTS_PER_PAGE),
  );

  const currentProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
    return filteredAndSortedProducts.slice(
      startIndex,
      startIndex + PRODUCTS_PER_PAGE,
    );
  }, [filteredAndSortedProducts, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, sortBy]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    requestAnimationFrame(() => {
      catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSortBy("featured");
  };

  const handleWishlistModal = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();

    if (!selectedProduct?._id || wishlistLoadingModal) return;

    if (!localStorage.getItem("token")) {
      toast.error("Please sign in to manage your wishlist.");
      navigate("/login");
      return;
    }

    try {
      setWishlistLoadingModal(true);
      const result = await toggleWishlist(selectedProduct._id);
      toast.success(result ? "Saved to wishlist" : "Removed from wishlist");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update your wishlist.",
      );
    } finally {
      setWishlistLoadingModal(false);
    }
  };

  const handleAddToCart = async (
    productId,
    requestedQuantity = 1,
    event,
  ) => {
    event?.stopPropagation();

    if (!localStorage.getItem("token")) {
      toast.error("Please sign in to add products to your cart.");
      navigate("/login");
      return;
    }

    try {
      setAddingId(productId);
      const { data } = await API.post("/cart/add", {
        productId,
        quantity: requestedQuantity,
      });
      toast.success(data.message || "Added to cart");
      window.dispatchEvent(new Event("cart-updated"));
      setSelectedProduct(null);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to add to cart.");
    } finally {
      setAddingId(null);
    }
  };

  const selectedStock = Number(selectedProduct?.stock || 0);
  const selectedProductPrice = getProductPrice(selectedProduct);
  const selectedImage =
    selectedProduct?.images?.[activeImage]?.url ||
    selectedProduct?.images?.[0]?.url ||
    PLACEHOLDER_IMAGE;
  const isSelectedWishlisted = isWishlisted(selectedProduct?._id);

  return (
    <>
      <style>{`
        @keyframes catalog-enter {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes catalog-modal-enter {
          from { opacity: 0; transform: translateY(18px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes catalog-glow {
          0%, 100% { transform: translate3d(0,0,0) scale(1); }
          50% { transform: translate3d(-24px,16px,0) scale(1.08); }
        }
        .catalog-grid > * {
          animation: catalog-enter .55s cubic-bezier(.22,1,.36,1) both;
        }
        .catalog-grid > *:nth-child(2) { animation-delay: 45ms; }
        .catalog-grid > *:nth-child(3) { animation-delay: 90ms; }
        .catalog-grid > *:nth-child(4) { animation-delay: 135ms; }
        .catalog-grid > *:nth-child(5) { animation-delay: 180ms; }
        .catalog-grid > *:nth-child(6) { animation-delay: 225ms; }
        .catalog-grid > *:nth-child(7) { animation-delay: 270ms; }
        .catalog-grid > *:nth-child(8) { animation-delay: 315ms; }
        .catalog-card { transition: transform .3s ease, box-shadow .3s ease, border-color .3s ease; }
        .catalog-card:hover { transform: translateY(-6px); box-shadow: 0 22px 45px -28px rgba(15,23,42,.45); }
        .catalog-modal { animation: catalog-modal-enter .35s cubic-bezier(.22,1,.36,1) both; }
        .catalog-glow { animation: catalog-glow 10s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .catalog-grid > *, .catalog-modal, .catalog-glow { animation: none !important; }
          .catalog-card { transition: none; }
        }
      `}</style>

      <Navbar />

      <main className="min-h-screen bg-slate-50 pt-16">
        <section className="relative overflow-hidden border-b border-slate-800 bg-slate-950 text-white">
          <div className="catalog-glow absolute -right-28 -top-40 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />

          <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Home</span>
              <ChevronDown className="h-3 w-3 -rotate-90" />
              <span className="font-medium text-slate-300">Catalog</span>
            </div>

            <div className="mt-4 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300 backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Kartify business catalog
                </div>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Products for modern purchasing
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
                  Compare transparent pricing, check live availability, review verified feedback, and purchase through secure checkout.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:min-w-[500px]">
                {[
                  [Boxes, "Products", catalogStats.total],
                  [PackageCheck, "In stock", catalogStats.inStock],
                  [BadgeCheck, "Reviewed", catalogStats.reviewed],
                  [ReceiptText, "Discounted", catalogStats.discounted],
                ].map(([Icon, label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-3 backdrop-blur"
                  >
                    <Icon className="h-4 w-4 text-slate-400" />
                    <p className="mt-2 text-lg font-semibold text-white">
                      {loading ? "—" : value}
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Secure checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-indigo-300" />
                Order tracking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ReceiptText className="h-3.5 w-3.5 text-amber-300" />
                GST-ready invoices
              </span>
            </div>
          </div>
        </section>

        <div className="sticky top-16 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products, SKU, category..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-1 items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`h-9 shrink-0 rounded-lg border px-3 text-xs font-semibold transition ${
                    selectedCategory === category
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
              aria-label="Sort products"
            >
              <option value="featured">Featured</option>
              <option value="rating">Customer rating</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name: A–Z</option>
            </select>
          </div>
        </div>

        <div
          ref={catalogRef}
          className="mx-auto max-w-7xl scroll-mt-36 px-4 py-7 sm:px-6 lg:px-8"
        >
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Catalog results
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">
                {searchQuery
                  ? `Results for “${searchQuery}”`
                  : selectedCategory !== "All"
                    ? selectedCategory
                    : "All products"}
              </h2>
            </div>
            {!loading && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm">
                  {filteredAndSortedProducts.length} results
                </span>
                {(searchQuery || selectedCategory !== "All" || sortBy !== "featured") && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-8 rounded-lg px-3 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            )}
          </div>

          {loading ? (
            <ProductGridSkeleton />
          ) : filteredAndSortedProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
              <Search className="mx-auto h-6 w-6 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No products found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try changing your search, category, or sorting options.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 h-9 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div
              key={`${currentPage}-${selectedCategory}-${sortBy}-${searchQuery}`}
              className="catalog-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {currentProducts.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onQuickView={setSelectedProduct}
                />
              ))}
            </div>
          )}

          {!loading && filteredAndSortedProducts.length > 0 && (
            <>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={filteredAndSortedProducts.length}
                pageSize={PRODUCTS_PER_PAGE}
              />

              <div className="mt-3 text-center text-[11px] text-slate-400">
                Secure checkout • Net pricing • GST invoice
              </div>
            </>
          )}
        </div>
      </main>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setSelectedProduct(null)}
            className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
            aria-label="Close product details"
          />

          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="catalog-modal relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute right-4 top-4 z-30 grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              aria-label="Close product details"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex-1 overflow-y-auto">
              <div className="grid lg:grid-cols-2">
                <div className="border-b border-slate-200 bg-slate-50 p-4 sm:p-6 lg:border-b-0 lg:border-r">
                  <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <img
                      src={selectedImage}
                      alt={selectedProduct.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {selectedProduct.images?.length > 1 && (
                    <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                      {selectedProduct.images.slice(0, 6).map((image, index) => (
                        <button
                          key={image.public_id || image.url || index}
                          type="button"
                          onClick={() => setActiveImage(index)}
                          className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                            activeImage === index
                              ? "border-slate-900"
                              : "border-transparent ring-1 ring-slate-200 hover:ring-slate-400"
                          }`}
                          aria-label={`View product image ${index + 1}`}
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

                <div className="p-5 sm:p-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {selectedProduct.category || "General"}
                  </p>
                  <h2
                    id="product-modal-title"
                    className="mt-1.5 pr-10 text-xl font-semibold leading-tight text-slate-950"
                  >
                    {selectedProduct.name}
                  </h2>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="text-sm font-semibold text-slate-800">
                        {Number(selectedProduct.rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {Number(selectedProduct.count || 0)} reviews
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline gap-2">
                    <span className="text-2xl font-semibold text-slate-950">
                      {formatPrice(selectedProductPrice.currentPrice)}
                    </span>
                    {selectedProductPrice.hasDiscount && (
                      <>
                        <span className="text-sm text-slate-400 line-through">
                          {formatPrice(selectedProductPrice.regularPrice)}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          {selectedProductPrice.discountPercent}% off
                        </span>
                      </>
                    )}
                  </div>

                  <p className="mt-4 text-sm leading-6 text-slate-600">
                    {selectedProduct.description ||
                      "Professional-grade product built for business use."}
                  </p>

                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          SKU
                        </dt>
                        <dd className="mt-1 font-medium text-slate-800">
                          {selectedProduct.sku ||
                            selectedProduct._id?.slice(-8).toUpperCase()}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Availability
                        </dt>
                        <dd
                          className={`mt-1 font-medium ${
                            selectedStock > 0
                              ? "text-emerald-700"
                              : "text-red-600"
                          }`}
                        >
                          {selectedStock > 0
                            ? `${selectedStock} units in stock`
                            : "Out of stock"}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-700">
                        Quantity
                      </span>
                      <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((current) => Math.max(1, current - 1))
                          }
                          disabled={quantity <= 1}
                          className="grid h-9 w-9 place-items-center text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-10 text-center text-xs font-semibold text-slate-900">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((current) =>
                              Math.min(selectedStock, current + 1),
                            )
                          }
                          disabled={
                            selectedStock === 0 || quantity >= selectedStock
                          }
                          className="grid h-9 w-9 place-items-center text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleAddToCart(selectedProduct._id, quantity)
                        }
                        disabled={
                          selectedStock === 0 ||
                          addingId === selectedProduct._id
                        }
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {addingId === selectedProduct._id && <LoadingSpinner />}
                        {addingId === selectedProduct._id
                          ? "Adding to cart"
                          : selectedStock > 0
                            ? `Add to cart • ${formatPrice(
                                selectedProductPrice.currentPrice * quantity,
                              )}`
                            : "Out of stock"}
                      </button>

                      <button
                        type="button"
                        onClick={handleWishlistModal}
                        disabled={wishlistLoadingModal}
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border transition focus:outline-none focus:ring-4 focus:ring-slate-900/10 ${
                          isSelectedWishlisted
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                        aria-label={
                          isSelectedWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                      >
                        {wishlistLoadingModal ? (
                          <LoadingSpinner dark={!isSelectedWishlisted} />
                        ) : (
                          <Heart
                            className={`h-4 w-4 ${
                              isSelectedWishlisted ? "fill-white" : ""
                            }`}
                          />
                        )}
                      </button>
                    </div>

                    <p className="mt-3 text-center text-[11px] text-slate-400">
                      Secure checkout • Business pricing • GST invoice
                    </p>
                  </div>
                </div>
              </div>

              <ProductReviews
                key={selectedProduct._id}
                productId={selectedProduct._id}
                productName={selectedProduct.name}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
