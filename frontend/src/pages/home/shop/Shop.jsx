import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";

import Navbar from "../../../components/navbar/Navbar";
import API from "../../../api/axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { Heart, ArrowRight } from "lucide-react";
import { useWishlist } from "../wishlist/WishlistContext";

// If your WishlistContext lives elsewhere, update the path above to:
// import { useWishlist } from "../../../context/WishlistContext";

const PLACEHOLDER_IMAGE =
  "https://via.placeholder.com/800x900?text=No+Image";

const STAGGER_MAX = 8;
const STAGGER_STEP_MS = 60;

const formatPrice = (value) => {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
};

/**
 * Render a product card with pricing, stock status, quick-view access, and wishlist controls.
 * @param {Object} product - The product displayed by the card.
 * @param {Function} onQuickView - Callback invoked when the card is selected.
 * @param {number} index - The card's position, used to stagger its entrance animation.
 */
function ProductCard({ product, onQuickView, index }) {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const wishlisted = isWishlisted(product?._id);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    console.log("❤️ HEART CLICKED");
    console.log("Product ID:", product?._id);

    const token = localStorage.getItem("token");
    console.log("Token exists:", !!token);

    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    if (!product?._id) {
      toast.error("Product ID missing");
      return;
    }

    if (wishlistLoading) {
      return;
    }

    try {
      setWishlistLoading(true);
      console.log("🚀 CALLING TOGGLE WISHLIST");
      const result = await toggleWishlist(product._id);
      console.log("✅ WISHLIST RESULT:", result);
      toast.success(result ? "Added to wishlist" : "Removed from wishlist");
    } catch (error) {
      console.error("❌ WISHLIST ERROR:", error);
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to update wishlist"
      );
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <div
      onClick={() => onQuickView(product)}
      style={{
        animationDelay: `${Math.min(index, STAGGER_MAX) * STAGGER_STEP_MS}ms`,
      }}
      className="group bg-white rounded-[24px] border border-neutral-200 overflow-hidden hover:border-neutral-300 hover:shadow-[0_20px_40px_-16px_rgba(0,0,0,0.08)] transition-all duration-300 cursor-pointer flex flex-col animate-[fadeIn_0.4s_ease-out_forwards] opacity-0"
    >
      {/* IMAGE */}
      <div className="relative aspect-[4/4.6] overflow-hidden bg-[#F6F6F3] p-3">
        <div className="w-full h-full rounded-[16px] overflow-hidden bg-white relative">
          <img
            src={
              product.images?.[0]?.url ||
              "https://via.placeholder.com/600x700?text=No+Image"
            }
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.06] transition duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
          />

          {/* STOCK */}
          <div className="absolute top-3 left-3 flex gap-1.5">
            {product.stock === 0 && (
              <span className="px-2.5 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-bold">
                SOLD OUT
              </span>
            )}
            {product.stock > 0 && product.stock < 10 && (
              <span className="px-2.5 py-1 rounded-full bg-amber-400 text-neutral-900 text-[11px] font-bold">
                LOW STOCK
              </span>
            )}
          </div>

          {/* ❤️ WISHLIST */}
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistLoading}
            aria-label={
              wishlisted ? "Remove from wishlist" : "Add to wishlist"
            }
            className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-white/90 backdrop-blur border border-neutral-200 grid place-items-center hover:bg-white shadow-sm disabled:opacity-50"
          >
            {wishlistLoading ? (
              <span className="w-4 h-4 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
            ) : (
              <Heart
                className={`w-4 h-4 transition ${
                  wishlisted
                    ? "fill-red-500 text-red-500"
                    : "text-neutral-500"
                }`}
              />
            )}
          </button>

          {/* QUICK VIEW */}
          <div className="absolute bottom-3 left-3 right-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition duration-300">
            <div className="w-full h-9 rounded-full bg-neutral-900 text-white grid place-items-center text-sm font-medium shadow-lg">
              Quick view
            </div>
          </div>
        </div>
      </div>

      {/* DETAILS */}
      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-[15px] font-semibold leading-tight line-clamp-1 text-neutral-900">
          {product.name}
        </h3>
        <p className="text-[13px] leading-5 text-neutral-500 line-clamp-2 mt-1 min-h-[40px]">
          {product.description || "Minimal, durable and made to last."}
        </p>
        <div className="flex items-end justify-between mt-4">
          <div>
            <div className="text-[17px] font-bold tracking-tight">
              ₹{product.price?.toLocaleString("en-IN")}
            </div>
            <span
              className={`text-xs font-medium ${
                product.stock > 0 ? "text-emerald-600" : "text-red-500"
              }`}
            >
              {product.stock > 0
                ? `● ${product.stock} in stock`
                : "● Out of stock"}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 group-hover:text-neutral-900">
            View
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </div>
      </div>
    </div>
  );
}

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");

  // Use global wishlist for modal as well (keeps ProductCard + Modal in sync)
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [wishlistLoadingModal, setWishlistLoadingModal] = useState(false);

  const navigate = useNavigate();

  const closeButtonRef = useRef(null);
  const modalRef = useRef(null);

  /*
   * Fetch products
   */
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        const { data } = await API.get("/product/product");
        if (!cancelled) {
          setProducts(Array.isArray(data.product) ? data.product : []);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          toast.error("Failed to load products");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  /*
   * Modal UX:
   * - Lock page scrolling
   * - Close with Escape
   * - Trap keyboard focus inside modal
   * - Restore previous focus on close
   */
  useEffect(() => {
    if (!selectedProduct) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const previousFocusedElement = document.activeElement;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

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
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );

      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement =
        focusableElements[focusableElements.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === firstElement
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    const animationFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(animationFrame);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusedElement?.focus?.();
    };
  }, [selectedProduct]);

  /*
   * Categories
   */
  const categories = useMemo(() => {
    const categorySet = new Set(
      products.map((product) => product.category).filter(Boolean)
    );
    return ["All", ...Array.from(categorySet)];
  }, [products]);

  /*
   * Search, filter and sort
   */
  const filteredAndSorted = useMemo(() => {
    let result = [...products];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter((product) => {
        const name = String(product.name || "").toLowerCase();
        const description = String(product.description || "").toLowerCase();
        return name.includes(query) || description.includes(query);
      });
    }

    if (selectedCategory !== "All") {
      result = result.filter(
        (product) => product.category === selectedCategory
      );
    }

    switch (sortBy) {
      case "price-low":
        result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
        break;
      case "price-high":
        result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
        break;
      case "name":
        result.sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        );
        break;
      default:
        break;
    }

    return result;
  }, [products, searchQuery, selectedCategory, sortBy]);

  /*
   * Wishlist for Modal (uses WishlistContext)
   */
  const handleWishlistModal = async (e) => {
    if (!selectedProduct?._id) return;
    e?.preventDefault();
    e?.stopPropagation();

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    if (wishlistLoadingModal) return;
    try {
      setWishlistLoadingModal(true);
      const result = await toggleWishlist(selectedProduct._id);
      toast.success(result ? "Added to wishlist" : "Removed from wishlist");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || error?.message || "Failed to update wishlist"
      );
    } finally {
      setWishlistLoadingModal(false);
    }
  };

  /*
   * Add product to cart
   */
  const handleAddToCart = async (productId, requestedQuantity = 1, event) => {
    event?.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login first");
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
      setSelectedProduct(null);
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to add to cart");
    } finally {
      setAddingId(null);
    }
  };

  const selectedStock = Number(selectedProduct?.stock || 0);
  const selectedPrice = Number(selectedProduct?.price || 0);
  const selectedComparePrice = Number(selectedProduct?.comparePrice || 0);
  const selectedRating = Number(selectedProduct?.rating || 0);
  const selectedReviewCount = Number(selectedProduct?.reviewCount || 0);

  const selectedProductImage =
    selectedProduct?.images?.[activeImage]?.url ||
    selectedProduct?.images?.[0]?.url ||
    PLACEHOLDER_IMAGE;

  const discountPercentage =
    selectedComparePrice > selectedPrice
      ? Math.round(
          ((selectedComparePrice - selectedPrice) / selectedComparePrice) * 100
        )
      : 0;

  const isSelectedWishlisted = isWishlisted(selectedProduct?._id);

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Static Collection Header */}
        <header className="border-b border-neutral-200 bg-white">
          <div className="max-w-[1280px] mx-auto px-6 py-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-medium tracking-wide mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                NEW COLLECTION 2026
              </div>
              <h1 className="text-[40px] font-bold tracking-[-0.03em] leading-none text-neutral-900">
                Shop
              </h1>
              <p className="mt-3 text-[15px] leading-6 text-neutral-500 max-w-lg">
                Curated essentials, designed for everyday life. Minimal, durable and made to last.
              </p>
            </div>
          </div>
        </header>

        {/* Compact Sticky Toolbar */}
        <section
          aria-label="Product filters"
          className="sticky top-[72px] z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-xl"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              {/* Search */}
              <div className="relative w-full lg:w-[300px] shrink-0 group">
                <svg
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 group-focus-within:text-neutral-900 transition"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M21 21l-4.3-4.3m1.8-5.2a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z" />
                </svg>
                <input
                  type="search"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="w-full h-10 pl-11 pr-10 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-full hover:bg-neutral-200 transition"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 min-w-0 flex-1">
                {/* Categories */}
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide min-w-0">
                  {categories.map((category) => (
                    <button
                      type="button"
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap border transition ${
                        selectedCategory === category
                          ? "bg-neutral-900 text-white border-neutral-900"
                          : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-900 hover:text-neutral-900"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                {/* Product count */}
                <span className="hidden xl:block text-sm text-neutral-500 whitespace-nowrap">
                  {filteredAndSorted.length} products
                </span>

                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  aria-label="Sort products"
                  className="h-9 shrink-0 pl-3 pr-8 bg-white border border-neutral-200 rounded-full text-sm font-medium text-neutral-700 focus:outline-none focus:border-neutral-900 cursor-pointer"
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Name: A - Z</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Product Grid */}
        <div className="max-w-[1280px] mx-auto px-6 py-10">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="bg-white rounded-[24px] border border-neutral-200 overflow-hidden animate-pulse">
                  <div className="h-[300px] bg-neutral-100" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-neutral-100 rounded-full w-3/4" />
                    <div className="h-3 bg-neutral-100 rounded-full w-full" />
                    <div className="h-8 bg-neutral-100 rounded-full w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-[32px] border border-dashed border-neutral-200">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-100 grid place-items-center mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#737373" strokeWidth="1.5">
                  <path d="M20 13V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6m16 0a2 2 0 01-2 2H6a2 2 0 01-2-2m16 0H4m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-neutral-900">No products found</h3>
              <p className="text-sm text-neutral-500 mt-1">Try adjusting your search or filters</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                  setSortBy("featured");
                }}
                className="mt-6 px-6 py-2.5 bg-neutral-900 text-white rounded-full text-sm font-medium hover:bg-neutral-800 transition"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredAndSorted.map((product, index) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  index={index}
                  onQuickView={setSelectedProduct}
                />
              ))}
            </div>
          )}

          {/* Footer Info */}
          {!loading && filteredAndSorted.length > 0 && (
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-5 bg-white rounded-2xl border border-neutral-200">
              <p className="text-sm text-neutral-500">
                Showing <span className="font-semibold text-neutral-900">{filteredAndSorted.length}</span> of{" "}
                <span className="font-semibold text-neutral-900">{products.length}</span> products
              </p>
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Free shipping on orders over ₹999
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Single Reusable Product Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="presentation">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedProduct(null)}
            className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]"
            aria-hidden="true"
          />

          {/* Modal */}
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            aria-describedby="product-modal-description"
            className="relative w-full sm:max-w-[960px] bg-white sm:rounded-[32px] rounded-t-[32px] max-h-[92vh] sm:max-h-[86vh] overflow-hidden animate-[slideUp_0.35s_cubic-bezier(0.16,1,0.3,1)] flex flex-col shadow-2xl"
          >
            {/* Close Button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 grid place-items-center hover:bg-neutral-50 transition shadow-sm"
              aria-label="Close product details"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <div className="overflow-y-auto flex-1">
              <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-0">
                {/* Modal Image */}
                <div className="bg-[#F6F6F3] p-4 sm:p-6">
                  <div className="aspect-[4/4.5] rounded-[20px] overflow-hidden bg-white border border-neutral-200">
                    <img
                      src={selectedProductImage}
                      alt={selectedProduct.name}
                      onError={(event) => {
                        event.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Image Thumbnails */}
                  {selectedProduct.images?.length > 1 && (
                    <div className="flex gap-2 mt-3 overflow-x-auto" role="tablist" aria-label="Product images">
                      {selectedProduct.images.slice(0, 4).map((image, index) => (
                        <button
                          type="button"
                          key={index}
                          role="tab"
                          aria-selected={activeImage === index}
                          aria-label={`View product image ${index + 1}`}
                          onClick={() => setActiveImage(index)}
                          className={`w-20 h-20 rounded-xl overflow-hidden shrink-0 border-2 transition ${
                            activeImage === index ? "border-neutral-900" : "border-neutral-200 hover:border-neutral-500"
                          }`}
                        >
                          <img src={image.url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modal Details */}
                <div className="p-6 sm:p-8 flex flex-col">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    {selectedProduct.category && (
                      <span className="px-3 py-1 rounded-full bg-neutral-100 border border-neutral-200 text-xs font-medium text-neutral-700">
                        {selectedProduct.category}
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        selectedStock > 0
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {selectedStock > 0 ? "In Stock" : "Out of Stock"}
                    </span>
                  </div>

                  <h2 id="product-modal-title" className="text-[28px] font-bold tracking-tight leading-tight text-neutral-900">
                    {selectedProduct.name}
                  </h2>

                  {/* Rating */}
                  <div className="flex items-center gap-3 mt-3">
                    {selectedRating > 0 ? (
                      <>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, index) => (
                            <svg
                              key={index}
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill={index < Math.round(selectedRating) ? "#111" : "none"}
                              stroke="#111"
                              strokeWidth="1.4"
                            >
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                          ))}
                        </div>
                        <span className="text-sm text-neutral-500">
                          {selectedRating.toFixed(1)}
                          {selectedReviewCount > 0 && ` (${selectedReviewCount} reviews)`}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-neutral-500">No reviews yet</span>
                    )}
                    <span className="w-1 h-1 rounded-full bg-neutral-300" />
                    <span className="text-sm text-neutral-500">{selectedStock} available</span>
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-3 mt-6">
                    <span className="text-[32px] font-bold tracking-tight text-neutral-900">{formatPrice(selectedPrice)}</span>
                    {selectedComparePrice > selectedPrice && (
                      <>
                        <span className="text-lg text-neutral-400 line-through">{formatPrice(selectedComparePrice)}</span>
                        {discountPercentage > 0 && (
                          <span className="px-2 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold border border-red-200">
                            SAVE {discountPercentage}%
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Description */}
                  <p id="product-modal-description" className="text-[15px] leading-6 text-neutral-600 mt-5">
                    {selectedProduct.description ||
                      "Crafted with premium materials and obsessive attention to detail. Minimal, functional and built to age beautifully. Designed for everyday use."}
                  </p>

                  {/* Features */}
                  <div className="grid grid-cols-3 gap-3 mt-6">
                    {[
                      {
                        icon: "M20 13V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5",
                        label: "Free Shipping",
                        sub: "Over ₹999",
                      },
                      {
                        icon: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
                        label: "Easy Returns",
                        sub: "30 days",
                      },
                      {
                        icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
                        label: "2 Year",
                        sub: "Warranty",
                      },
                    ].map((feature) => (
                      <div key={feature.label} className="rounded-2xl bg-neutral-50 border border-neutral-200 p-3 text-center">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="1.5" className="mx-auto">
                          <path d={feature.icon} strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="text-xs font-semibold text-neutral-900 mt-1.5">{feature.label}</div>
                        <div className="text-[11px] text-neutral-500">{feature.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Quantity and Actions */}
                  <div className="mt-auto pt-8 space-y-4">
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-medium text-neutral-700">Quantity</span>
                      <div className="inline-flex items-center rounded-full border border-neutral-200 bg-white p-1">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={quantity <= 1}
                          aria-label="Decrease quantity"
                          className="w-8 h-8 rounded-full hover:bg-neutral-100 grid place-items-center transition disabled:opacity-40"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 12h14" />
                          </svg>
                        </button>
                        <span className="w-12 text-center text-sm font-semibold" aria-live="polite">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.min(selectedStock, q + 1))}
                          disabled={selectedStock === 0 || quantity >= selectedStock}
                          aria-label="Increase quantity"
                          className="w-8 h-8 rounded-full hover:bg-neutral-100 grid place-items-center transition disabled:opacity-40"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                        </button>
                      </div>
                      <span className="text-xs text-neutral-500 ml-auto">{selectedStock} in stock</span>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(selectedProduct._id, quantity)}
                        disabled={selectedStock === 0 || addingId === selectedProduct._id}
                        className="flex-1 h-[52px] rounded-full bg-neutral-900 text-white font-semibold text-[15px] hover:bg-black disabled:bg-neutral-200 disabled:text-neutral-500 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.4)]"
                      >
                        {addingId === selectedProduct._id ? (
                          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                              <path d="M9 8h6a2 2 0 012 2v8a2 2 0 01-2 2H9a2 2 0 01-2-2v-8a2 2 0 012-2z" />
                              <path d="M9 8a3 3 0 016 0" />
                            </svg>
                            {selectedStock > 0 ? `Add to Cart — ${formatPrice(selectedPrice * quantity)}` : "Sold Out"}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleWishlistModal}
                        disabled={wishlistLoadingModal}
                        aria-label={isSelectedWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                        className={`w-[52px] h-[52px] rounded-full border grid place-items-center shrink-0 transition disabled:opacity-50 ${
                          isSelectedWishlisted
                            ? "bg-neutral-900 border-neutral-900 text-white"
                            : "bg-white border-neutral-200 hover:border-neutral-900"
                        }`}
                      >
                        {wishlistLoadingModal ? (
                          <span className="w-5 h-5 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
                        ) : (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill={isSelectedWishlisted ? "currentColor" : "none"}
                            stroke="currentColor"
                            strokeWidth="1.6"
                          >
                            <path d="M12 21s-6.7-4.35-9.17-8.5A5.5 5.5 0 0112 4.5 5.5 5.5 0 0121.17 12.5C18.7 16.65 12 21 12 21z" />
                          </svg>
                        )}
                      </button>
                    </div>

                    <p className="text-center text-xs text-neutral-500 flex items-center justify-center gap-1.5">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                      Secure checkout • Cash on delivery available
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(16px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .line-clamp-1 {
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </>
  );
};

export default Shop;
