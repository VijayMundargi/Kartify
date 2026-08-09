import { useCallback, useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../api/axios.js";
import Navbar from "../../components/navbar/Navbar.jsx";
import toast from "react-hot-toast";
import {
  Search,
  ShoppingBag,
  Star,
  Heart,
  ArrowRight,
  Sparkles,
  X,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
} from "lucide-react";

const GRID_CLASS = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
const SKELETON_COUNT = 8;
const SEARCH_DEBOUNCE_MS = 300;
const STAGGER_MAX = 12;
const STAGGER_STEP_MS = 40;

/**
 * Display a product quick-view modal with product details, quantity controls, and cart actions.
 * @param {Object|null} product - The product to display.
 * @param {boolean} open - Whether the modal is visible.
 * @param {Function} onClose - Callback invoked when the modal closes.
 */
function QuickViewModal({ product, open, onClose }) {
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      setQty(1);
    } else document.body.style.overflow = "unset";
    return () => (document.body.style.overflow = "unset");
  }, [open]);

  if (!open || !product) return null;

  const handleAdd = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    try {
      setAdding(true);
      const { data } = await API.post("/cart/add", { productId: product._id, quantity: qty });
      toast.success(data.message || "Added to cart");
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to add to cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div onClick={onClose} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]" />
      <div className="relative w-full sm:max-w-[880px] bg-white sm:rounded-[32px] rounded-t-[32px] max-h-[92vh] sm:max-h-[86vh] overflow-hidden shadow-2xl animate-[slideUp_0.35s_cubic-bezier(0.16,1,0.3,1)] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 grid place-items-center hover:bg-neutral-50 shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="overflow-y-auto flex-1">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
            {/* Image */}
            <div className="bg-[#F6F6F3] p-4 sm:p-6">
              <div className="aspect-[4/4.5] rounded-[20px] overflow-hidden bg-white border border-neutral-200">
                <img src={product.images?.[0]?.url || "https://via.placeholder.com/800x900?text=No+Image"} alt={product.name} className="w-full h-full object-cover" />
              </div>
              {product.images?.length > 1 && (
                <div className="flex gap-2 mt-3">
                  {product.images.slice(0, 4).map((img, i) => (
                    <div key={i} className="w-16 h-16 rounded-xl overflow-hidden border-2 border-neutral-900 shrink-0">
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="p-6 sm:p-8 flex flex-col">
              {product.category && (
                <span className="inline-flex w-fit px-3 py-1 rounded-full bg-neutral-100 border border-neutral-200 text-xs font-medium text-neutral-700">
                  {product.category}
                </span>
              )}
              <h2 className="text-[26px] font-bold tracking-tight leading-none text-neutral-900 mt-3">{product.name}</h2>
              <div className="flex items-center gap-2 mt-2">
                <span className="flex items-center gap-1 text-xs font-medium">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> 4.8 (124)
                </span>
                <span className="w-1 h-1 rounded-full bg-neutral-300" />
                <span className={`text-xs font-medium ${product.stock > 0 ? "text-emerald-600" : "text-red-500"}`}>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>
              </div>

              <div className="flex items-baseline gap-3 mt-5">
                <span className="text-[28px] font-bold tracking-tight">₹{product.price?.toLocaleString("en-IN")}</span>
                {product.comparePrice && <span className="text-sm text-neutral-400 line-through">₹{product.comparePrice.toLocaleString("en-IN")}</span>}
              </div>

              <p className="text-sm leading-6 text-neutral-600 mt-4 line-clamp-4">
                {product.description || "Minimal design, premium materials. Built for daily use and made to last."}
              </p>

              <div className="grid grid-cols-3 gap-2 mt-6">
                {[
                  { icon: Truck, label: "Free Ship", sub: "Over ₹999" },
                  { icon: ShieldCheck, label: "2 Year", sub: "Warranty" },
                  { icon: ShoppingBag, label: "Returns", sub: "30 days" },
                ].map((f) => (
                  <div key={f.label} className="rounded-2xl bg-neutral-50 border border-neutral-200 p-3 text-center">
                    <f.icon className="w-5 h-5 mx-auto text-neutral-900" />
                    <div className="text-xs font-semibold mt-1">{f.label}</div>
                    <div className="text-[11px] text-neutral-500">{f.sub}</div>
                  </div>
                ))}
              </div>

              <div className="mt-auto pt-6 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">Qty</span>
                  <div className="inline-flex items-center rounded-full border border-neutral-200 p-1">
                    <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-8 h-8 rounded-full hover:bg-neutral-100 grid place-items-center">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold">{qty}</span>
                    <button onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))} className="w-8 h-8 rounded-full hover:bg-neutral-100 grid place-items-center">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <Link to={`/product/${product._id}`} onClick={onClose} className="ml-auto text-xs font-medium underline hover:no-underline">
                    Full details →
                  </Link>
                </div>
                <button
                  onClick={handleAdd}
                  disabled={product.stock === 0 || adding}
                  className="w-full h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black disabled:bg-neutral-200 disabled:text-neutral-500 flex items-center justify-center gap-2"
                >
                  {adding ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ShoppingBag className="w-4 h-4" />}
                  {adding ? "Adding..." : `Add to Cart — ₹${(product.price * qty).toLocaleString("en-IN")}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-[24px] border border-neutral-200 bg-white">
      <div className="aspect-[4/4.6] bg-neutral-100 m-3 rounded-[16px]" />
      <div className="space-y-2 p-5">
        <div className="h-3 w-3/4 rounded-full bg-neutral-200" />
        <div className="h-3 w-1/2 rounded-full bg-neutral-100" />
        <div className="h-5 w-20 rounded-full bg-neutral-100 mt-3" />
      </div>
    </div>
  );
}

/**
 * Displays an error message with an option to retry the failed operation.
 * @param {Function} onRetry - Callback invoked when the user clicks the retry button.
 */
function ErrorState({ onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[24px] border border-neutral-200">
      <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 grid place-items-center mb-3">
        <X className="w-6 h-6 text-red-600" />
      </div>
      <p className="font-semibold text-neutral-900">Something went wrong</p>
      <p className="text-sm text-neutral-500 mt-1">Check your connection and try again.</p>
      <button onClick={onRetry} className="mt-4 px-6 py-2.5 rounded-full bg-neutral-900 text-white text-sm font-medium hover:bg-black transition">
        Retry
      </button>
    </div>
  );
}

/**
 * Displays a message for an empty product result and provides a link to the shop.
 * @param {Object} props - Component properties.
 * @param {string} [props.search] - Search term associated with the empty result.
 * @returns {JSX.Element} The empty product state.
 */
function EmptyState({ search }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[24px] border border-dashed border-neutral-200">
      <div className="w-14 h-14 rounded-2xl bg-neutral-100 border border-neutral-200 grid place-items-center mb-4">
        <Search className="w-6 h-6 text-neutral-400" />
      </div>
      <p className="font-semibold text-neutral-900">No products found</p>
      <p className="text-sm text-neutral-500 mt-1">{search ? `No results for "${search}" — try another term` : "Check back later for new arrivals"}</p>
      <Link to="/shop" className="mt-4 inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-neutral-900 text-white text-sm font-medium">
        Browse shop <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

/**
 * Renders a product card with product details, stock status, wishlist controls, and quick-view access.
 * @param {Object} product - The product displayed by the card.
 * @param {Function} onQuickView - Callback invoked when the card requests a product quick view.
 * @param {number} index - The card's position, used to stagger its entrance animation.
 */
function ProductCard({ product, onQuickView, index }) {
  const [wish, setWish] = useState(false);
  return (
    <div
      onClick={() => onQuickView(product)}
      style={{ animationDelay: `${Math.min(index, STAGGER_MAX) * STAGGER_STEP_MS}ms` }}
      className="group bg-white rounded-[24px] border border-neutral-200 overflow-hidden hover:border-neutral-300 hover:shadow-[0_20px_40px_-16px_rgba(0,0,0,0.08)] transition-all duration-300 cursor-pointer flex flex-col animate-[fadeIn_0.4s_ease-out_forwards] opacity-0"
    >
      <div className="relative aspect-[4/4.6] overflow-hidden bg-[#F6F6F3] p-3">
        <div className="w-full h-full rounded-[16px] overflow-hidden bg-white relative">
          <img src={product.images?.[0]?.url || "https://via.placeholder.com/600x700?text=No+Image"} alt={product.name} className="w-full h-full object-cover group-hover:scale-[1.06] transition duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]" />
          <div className="absolute top-3 left-3 flex gap-1.5">
            {product.stock === 0 && <span className="px-2.5 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-bold">SOLD OUT</span>}
            {product.stock > 0 && product.stock < 10 && <span className="px-2.5 py-1 rounded-full bg-amber-400 text-neutral-900 text-[11px] font-bold">LOW STOCK</span>}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setWish(!wish);
              toast.success(wish ? "Removed from wishlist" : "Added to wishlist");
            }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur border border-neutral-200 grid place-items-center hover:bg-white shadow-sm"
          >
            <Heart className={`w-4 h-4 ${wish ? "fill-neutral-900 text-neutral-900" : "text-neutral-500"}`} />
          </button>
          <div className="absolute bottom-3 left-3 right-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition duration-300">
            <div className="w-full h-9 rounded-full bg-neutral-900 text-white grid place-items-center text-sm font-medium shadow-lg">Quick view</div>
          </div>
        </div>
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-[15px] font-semibold leading-tight line-clamp-1 text-neutral-900">{product.name}</h3>
        <p className="text-[13px] leading-5 text-neutral-500 line-clamp-2 mt-1 min-h-[40px]">{product.description || "Minimal, durable and made to last."}</p>
        <div className="flex items-end justify-between mt-4">
          <div>
            <div className="text-[17px] font-bold tracking-tight">₹{product.price?.toLocaleString("en-IN")}</div>
            <span className={`text-xs font-medium ${product.stock > 0 ? "text-emerald-600" : "text-red-500"}`}>{product.stock > 0 ? `● ${product.stock} in stock` : "● Out of stock"}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 group-hover:text-neutral-900">
            View <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Render the product discovery home page with search, category filters, product results, and quick-view interactions.
 */
export default function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await API.get("/product/product", {
          params: { search: debouncedSearch },
          signal: controller.signal,
        });
        setProducts(data.product ?? []);
      } catch (err) {
        if (err.name !== "CanceledError") {
          console.error(err);
          setError("Something went wrong while loading products.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
    return () => controller.abort();
  }, [debouncedSearch, retryCount]);

  const handleRetry = useCallback(() => setRetryCount((c) => c + 1), []);
  const hasProducts = products.length > 0;
  const resultLabel = debouncedSearch ? `Results for "${debouncedSearch}"` : "All Products";

  const categories = useMemo(() => {
    const s = new Set(products.map((p) => p.category).filter(Boolean));
    return Array.from(s).slice(0, 5);
  }, [products]);

  return (
    <>
      <Navbar onSearch={setSearch} />

      <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Hero */}
        <div className="bg-white border-b border-neutral-200">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-8 sm:py-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" /> NEW SEASON • CURATED ESSENTIALS
                </div>
                <h1 className="mt-3 text-[32px] sm:text-[40px] font-bold tracking-tight leading-none text-neutral-900">
                  Discover <span className="font-light">your</span> next favorite
                </h1>
                <p className="mt-3 text-sm sm:text-[15px] leading-6 text-neutral-500 max-w-xl">
                  Minimal design, premium materials. Search instantly — results update as you type.
                </p>
                {categories.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-5">
                    {categories.map((c) => (
                      <button
                        key={c}
                        onClick={() => setSearch(c)}
                        className="px-3.5 py-1.5 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-medium hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Search hero - desktop */}
              <div className="w-full lg:max-w-[420px]">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full h-12 pl-11 pr-4 bg-white border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
                  />
                  {search && (
                    <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-3 text-xs text-neutral-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live search • {debouncedSearch ? `filtering for "${debouncedSearch}"` : "try ‘backpack’ or ‘sneakers’"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-8">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-neutral-900">{resultLabel}</h2>
              {!loading && !error && (
                <p className="text-sm text-neutral-500 mt-0.5">
                  {products.length} {products.length === 1 ? "item" : "items"} found {debouncedSearch && "• debounced 300ms"}
                </p>
              )}
            </div>
            <Link to="/shop" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900">
              View shop <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {error && <ErrorState onRetry={handleRetry} />}

          {loading && !error && (
            <div className={GRID_CLASS}>
              {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          )}

          {!loading && !error && (hasProducts ? (
            <>
              <div className={GRID_CLASS}>
                {products.map((product, i) => (
                  <ProductCard key={product._id} product={product} index={i} onQuickView={setSelectedProduct} />
                ))}
              </div>
              <div className="mt-10 flex items-center justify-center gap-2 text-xs text-neutral-500">
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" /> Showing {products.length} products • Click any card for quick view
              </div>
            </>
          ) : (
            <EmptyState search={debouncedSearch} />
          ))}
        </div>
      </div>

      {/* ── SINGLE MODAL INSTANCE FOR ALL PRODUCTS ── */}
      <QuickViewModal product={selectedProduct} open={!!selectedProduct} onClose={() => setSelectedProduct(null)} />

      <style>{`
        @keyframes fadeIn { from { opacity:0; transform: translateY(8px);} to {opacity:1; transform: translateY(0);} }
        @keyframes slideUp { from { transform: translateY(16px); opacity:0 } to { transform: translateY(0); opacity:1 } }
        @keyframes fadeInBg { from { opacity:0 } to { opacity:1 } }
      `}</style>
    </>
  );
}
