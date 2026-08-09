import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { useWishlist } from "./WishlistContext";

const PLACEHOLDER_IMAGE =
  "https://via.placeholder.com/800x900?text=No+Image";

const formatPrice = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function Wishlist() {
  const navigate = useNavigate();
  const { toggleWishlist } = useWishlist();

  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [addingId, setAddingId] = useState(null);

  // Single reusable modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const closeButtonRef = useRef(null);
  const modalRef = useRef(null);

  const fetchWishlist = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/wishlist");
      setWishlist(data?.wishlist || []);
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error("Please login to view your wishlist");
        navigate("/login");
        return;
      }
      toast.error(error.response?.data?.message || "Failed to load wishlist");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  // Modal UX
  useEffect(() => {
    if (!selectedProduct) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const prevActive = document.activeElement;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    setQuantity(1);
    setActiveImage(0);
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setSelectedProduct(null);
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = modalRef.current?.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!nodes?.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    const raf = requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      document.removeEventListener("keydown", handleKeyDown);
      prevActive?.focus?.();
    };
  }, [selectedProduct]);

  const removeWishlist = async (productId, e) => {
    e?.stopPropagation();
    try {
      setRemovingId(productId);
      await toggleWishlist(productId);
      setWishlist((current) => current.filter((p) => p._id !== productId));
      if (selectedProduct?._id === productId) setSelectedProduct(null);
      toast.success("Removed from wishlist");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to remove wishlist item");
    } finally {
      setRemovingId(null);
    }
  };

  const addToCart = async (product, e, requestedQty = 1) => {
    e?.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    try {
      setAddingId(product._id);
      const { data } = await API.post("/cart/add", {
        productId: product._id,
        quantity: requestedQty,
      });
      toast.success(data?.message || "Added to cart");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add product to cart");
    } finally {
      setAddingId(null);
    }
  };

  const selectedStock = Number(selectedProduct?.stock || 0);
  const selectedPrice = Number(selectedProduct?.price || 0);
  const selectedComparePrice = Number(selectedProduct?.comparePrice || 0);
  const discount =
    selectedComparePrice > selectedPrice
      ? Math.round(((selectedComparePrice - selectedPrice) / selectedComparePrice) * 100)
      : 0;
  const selectedImage =
    selectedProduct?.images?.[activeImage]?.url ||
    selectedProduct?.images?.[0]?.url ||
    PLACEHOLDER_IMAGE;

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
          <header className="border-b border-neutral-200 bg-white">
            <div className="max-w-[1280px] mx-auto px-6 py-8">
              <div className="h-7 w-40 bg-neutral-200 rounded-full animate-pulse" />
              <div className="h-4 w-64 bg-neutral-100 rounded-full animate-pulse mt-3" />
            </div>
          </header>
          <div className="max-w-[1280px] mx-auto px-6 py-8">
            <div className="bg-white rounded-[24px] border border-neutral-200 overflow-hidden animate-pulse">
              <div className="h-12 bg-neutral-50 border-b border-neutral-200" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-4 p-6 border-b border-neutral-100 last:border-0">
                  <div className="w-20 h-20 bg-neutral-100 rounded-xl" />
                  <div className="flex-1 space-y-3 py-2">
                    <div className="h-4 bg-neutral-100 rounded w-1/3" />
                    <div className="h-3 bg-neutral-100 rounded w-1/2" />
                  </div>
                  <div className="w-24 h-8 bg-neutral-100 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Header */}
        <header className="border-b border-neutral-200 bg-white">
          <div className="max-w-[1280px] mx-auto px-6 py-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-medium tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  WISHLIST
                </div>
                <h1 className="text-[32px] sm:text-[36px] font-bold tracking-[-0.03em] leading-none text-neutral-900 mt-4">
                  My Wishlist
                </h1>
                <p className="mt-2 text-[15px] leading-6 text-neutral-500">
                  {wishlist.length === 0
                    ? "Your saved favourites — available anytime"
                    : `${wishlist.length} ${wishlist.length === 1 ? "item" : "items"} saved • Ready to move to cart`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-medium text-neutral-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {wishlist.length} items
                </span>
                <button
                  onClick={() => navigate("/shop")}
                  className="h-10 px-5 rounded-full bg-neutral-900 text-white text-sm font-medium hover:bg-black transition inline-flex items-center gap-2"
                >
                  Continue shopping
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-[1280px] mx-auto px-6 py-8">
          {wishlist.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-[32px] py-16 px-6 sm:py-20 text-center overflow-hidden relative">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-50 via-transparent to-transparent pointer-events-none" />
              <div className="relative max-w-md mx-auto">
                <div className="w-20 h-20 mx-auto rounded-[20px] bg-neutral-900 grid place-items-center shadow-lg">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.6">
                    <path d="M12 21s-6.7-4.35-9.17-8.5A5.5 5.5 0 0112 4.5 5.5 5.5 0 0121.17 12.5C18.7 16.65 12 21 12 21z" />
                  </svg>
                </div>
                <h2 className="text-[22px] font-bold tracking-tight text-neutral-900 mt-6">Your wishlist is empty</h2>
                <p className="text-sm leading-6 text-neutral-500 mt-2">
                  Tap the heart on any product to save it here. Your favourites will be waiting for you.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
                  <button onClick={() => navigate("/shop")} className="h-11 px-7 rounded-full bg-neutral-900 text-white text-sm font-semibold hover:bg-black transition">
                    Explore products
                  </button>
                  <button onClick={() => navigate("/")} className="h-11 px-7 rounded-full bg-white border border-neutral-200 text-sm font-semibold hover:border-neutral-900 transition">
                    Go to home
                  </button>
                </div>
                <p className="text-xs text-neutral-400 mt-6">Free shipping on orders over ₹999 • Easy 30-day returns</p>
              </div>
            </div>
          ) : (
            <>
              {/* Summary Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <p className="text-sm text-neutral-500">
                  <span className="font-semibold text-neutral-900">{wishlist.length}</span> {wishlist.length === 1 ? "product" : "products"} in wishlist
                </p>
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Free shipping on orders over ₹999
                </div>
              </div>

              {/* DESKTOP TABLE */}
              <div className="hidden lg:block bg-white rounded-[24px] border border-neutral-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-200">
                        <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-widest text-neutral-500 uppercase">Product</th>
                        <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-widest text-neutral-500 uppercase">Price</th>
                        <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-widest text-neutral-500 uppercase">Stock Status</th>
                        <th className="text-right px-6 py-4 text-[11px] font-semibold tracking-widest text-neutral-500 uppercase">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {wishlist.map((product) => {
                        const stock = Number(product.stock || 0);
                        const price = Number(product.price || 0);
                        const comparePrice = Number(product.comparePrice || 0);
                        const isOut = stock === 0;
                        const low = stock > 0 && stock < 10;
                        const discountPct =
                          comparePrice > price ? Math.round(((comparePrice - price) / comparePrice) * 100) : 0;

                        return (
                          <tr
                            key={product._id}
                            onClick={() => setSelectedProduct(product)}
                            className="group hover:bg-neutral-50/70 transition cursor-pointer"
                          >
                            {/* Product */}
                            <td className="px-6 py-5">
                              <div className="flex items-center gap-4">
                                <div className="w-[72px] h-[72px] rounded-xl overflow-hidden bg-[#F6F6F3] border border-neutral-200 shrink-0">
                                  <img
                                    src={product.images?.[0]?.url || PLACEHOLDER_IMAGE}
                                    alt={product.name || "Product"}
                                    onError={(e) => (e.currentTarget.src = PLACEHOLDER_IMAGE)}
                                    className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-500"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[14px] font-semibold leading-5 text-neutral-900 line-clamp-1 group-hover:text-black">
                                    {product.name}
                                  </div>
                                  <div className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                                    {product.category || "General"} • {product.description?.slice(0, 48) || "Minimal, durable and made to last"}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedProduct(product);
                                    }}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 mt-1.5"
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                      <circle cx="12" cy="12" r="3" />
                                    </svg>
                                    Quick view
                                  </button>
                                </div>
                              </div>
                            </td>

                            {/* Price */}
                            <td className="px-6 py-5 align-middle">
                              <div className="flex flex-col">
                                <span className="text-[15px] font-bold tracking-tight text-neutral-900">{formatPrice(price)}</span>
                                {comparePrice > price && (
                                  <span className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-xs text-neutral-400 line-through">{formatPrice(comparePrice)}</span>
                                    <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">-{discountPct}%</span>
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Stock */}
                            <td className="px-6 py-5 align-middle">
                              {isOut ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  Out of stock
                                </span>
                              ) : low ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold ring-1 ring-amber-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                  Low stock • {stock} left
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold ring-1 ring-emerald-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  In stock • {stock}
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="px-6 py-5 align-middle">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => removeWishlist(product._id, e)}
                                  disabled={removingId === product._id}
                                  className="w-9 h-9 rounded-full border border-neutral-200 bg-white grid place-items-center hover:border-neutral-900 hover:bg-neutral-50 transition disabled:opacity-50"
                                  aria-label="Remove from wishlist"
                                  title="Remove"
                                >
                                  {removingId === product._id ? (
                                    <span className="w-4 h-4 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
                                  ) : (
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.6">
                                      <path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 01-2 2H9a2 2 0 01-2-2V6h10z" />
                                    </svg>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => addToCart(product, e, 1)}
                                  disabled={isOut || addingId === product._id}
                                  className={`h-9 px-5 rounded-full text-sm font-medium inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                                    isOut
                                      ? "bg-neutral-100 text-neutral-400 cursor-not-allowed"
                                      : "bg-neutral-900 text-white hover:bg-black shadow-sm"
                                  }`}
                                >
                                  {addingId === product._id ? (
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                  ) : (
                                    <>
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                        <path d="M9 8h6a2 2 0 012 2v8a2 2 0 01-2 2H9a2 2 0 01-2-2v-8a2 2 0 012-2z" />
                                        <path d="M9 8a3 3 0 016 0" />
                                      </svg>
                                      {isOut ? "Sold out" : "Add to cart"}
                                    </>
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer */}
                <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between">
                  <span className="text-xs text-neutral-500">Click any row for quick view • Prices inclusive of taxes</span>
                  <button
                    onClick={() => navigate("/shop")}
                    className="text-xs font-semibold text-neutral-900 hover:underline inline-flex items-center gap-1"
                  >
                    Continue shopping <span aria-hidden>→</span>
                  </button>
                </div>
              </div>

              {/* MOBILE / TABLET: Stacked Table Rows (still table-like but responsive) */}
              <div className="lg:hidden space-y-3">
                {wishlist.map((product) => {
                  const stock = Number(product.stock || 0);
                  const price = Number(product.price || 0);
                  const comparePrice = Number(product.comparePrice || 0);
                  const isOut = stock === 0;
                  const low = stock > 0 && stock < 10;

                  return (
                    <div
                      key={product._id}
                      onClick={() => setSelectedProduct(product)}
                      className="bg-white rounded-[20px] border border-neutral-200 overflow-hidden flex gap-3 p-3 hover:border-neutral-300 transition cursor-pointer"
                    >
                      <div className="w-24 h-24 rounded-xl overflow-hidden bg-[#F6F6F3] border border-neutral-200 shrink-0">
                        <img
                          src={product.images?.[0]?.url || PLACEHOLDER_IMAGE}
                          alt={product.name}
                          onError={(e) => (e.currentTarget.src = PLACEHOLDER_IMAGE)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 py-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[14px] font-semibold leading-4 text-neutral-900 line-clamp-1 pr-2">{product.name}</h3>
                          <button
                            type="button"
                            onClick={(e) => removeWishlist(product._id, e)}
                            disabled={removingId === product._id}
                            className="w-8 h-8 rounded-full bg-neutral-50 border border-neutral-200 grid place-items-center shrink-0"
                          >
                            {removingId === product._id ? (
                              <span className="w-3.5 h-3.5 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
                            ) : (
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" strokeWidth="1.6">
                                <path d="M12 21s-6.7-4.35-9.17-8.5A5.5 5.5 0 0112 4.5 5.5 5.5 0 0121.17 12.5C18.7 16.65 12 21 12 21z" />
                              </svg>
                            )}
                          </button>
                        </div>
                        <div className="flex items-baseline gap-1.5 mt-1">
                          <span className="text-[15px] font-bold text-neutral-900">{formatPrice(price)}</span>
                          {comparePrice > price && (
                            <span className="text-xs text-neutral-400 line-through">{formatPrice(comparePrice)}</span>
                          )}
                        </div>
                        <div className="mt-1">
                          {isOut ? (
                            <span className="text-xs font-medium text-red-600">● Out of stock</span>
                          ) : low ? (
                            <span className="text-xs font-medium text-amber-600">● Low stock • {stock} left</span>
                          ) : (
                            <span className="text-xs font-medium text-emerald-600">● In stock • {stock}</span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProduct(product);
                            }}
                            className="h-9 rounded-full border border-neutral-200 bg-white text-xs font-medium"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={(e) => addToCart(product, e, 1)}
                            disabled={isOut || addingId === product._id}
                            className={`h-9 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1 ${
                              isOut ? "bg-neutral-100 text-neutral-400" : "bg-neutral-900 text-white"
                            }`}
                          >
                            {addingId === product._id ? (
                              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : isOut ? (
                              "Sold out"
                            ) : (
                              "Add to cart"
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      {/* SINGLE MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="presentation">
          <div onClick={() => setSelectedProduct(null)} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]" aria-hidden="true" />
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wishlist-modal-title"
            className="relative w-full sm:max-w-[960px] bg-white sm:rounded-[32px] rounded-t-[32px] max-h-[92vh] sm:max-h-[86vh] overflow-hidden animate-[slideUp_0.35s_cubic-bezier(0.16,1,0.3,1)] flex flex-col shadow-2xl"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 grid place-items-center hover:bg-neutral-50 transition shadow-sm"
              aria-label="Close"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <div className="overflow-y-auto flex-1">
              <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-0">
                <div className="bg-[#F6F6F3] p-4 sm:p-6">
                  <div className="aspect-[4/4.5] rounded-[20px] overflow-hidden bg-white border border-neutral-200">
                    <img
                      src={selectedImage}
                      alt={selectedProduct.name}
                      onError={(e) => (e.currentTarget.src = PLACEHOLDER_IMAGE)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {selectedProduct.images?.length > 1 && (
                    <div className="flex gap-2 mt-3 overflow-x-auto">
                      {selectedProduct.images.slice(0, 4).map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveImage(i)}
                          className={`w-20 h-20 rounded-xl overflow-hidden shrink-0 border-2 transition ${
                            activeImage === i ? "border-neutral-900" : "border-neutral-200 hover:border-neutral-400"
                          }`}
                          aria-label={`View image ${i + 1}`}
                        >
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-6 sm:p-8 flex flex-col">
                  {selectedProduct.category && (
                    <span className="inline-flex self-start px-3 py-1 rounded-full bg-neutral-100 border border-neutral-200 text-xs font-medium text-neutral-700 mb-3">
                      {selectedProduct.category}
                    </span>
                  )}
                  <h2 id="wishlist-modal-title" className="text-[26px] font-bold tracking-tight leading-tight text-neutral-900">
                    {selectedProduct.name}
                  </h2>
                  <div className="flex items-baseline gap-3 mt-4">
                    <span className="text-[28px] font-bold tracking-tight text-neutral-900">{formatPrice(selectedPrice)}</span>
                    {selectedComparePrice > selectedPrice && (
                      <>
                        <span className="text-base text-neutral-400 line-through">{formatPrice(selectedComparePrice)}</span>
                        {discount > 0 && <span className="px-2 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold border border-red-200">SAVE {discount}%</span>}
                      </>
                    )}
                  </div>
                  <p className="text-[15px] leading-6 text-neutral-600 mt-4">
                    {selectedProduct.description || "Crafted with premium materials. Minimal, durable and made to last."}
                  </p>
                  <div
                    className={`inline-flex self-start mt-4 px-3 py-1 rounded-full text-xs font-semibold border ${
                      selectedStock > 0 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    {selectedStock > 0 ? `● ${selectedStock} in stock` : "● Out of stock"}
                  </div>

                  <div className="mt-auto pt-8 space-y-4">
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-medium text-neutral-700">Quantity</span>
                      <div className="inline-flex items-center rounded-full border border-neutral-200 bg-white p-1">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={quantity <= 1}
                          className="w-8 h-8 rounded-full hover:bg-neutral-100 grid place-items-center disabled:opacity-40 transition"
                          aria-label="Decrease quantity"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 12h14" />
                          </svg>
                        </button>
                        <span className="w-12 text-center text-sm font-semibold">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.min(selectedStock || 99, q + 1))}
                          disabled={selectedStock === 0 || quantity >= selectedStock}
                          className="w-8 h-8 rounded-full hover:bg-neutral-100 grid place-items-center disabled:opacity-40 transition"
                          aria-label="Increase quantity"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={(e) => addToCart(selectedProduct, e, quantity)}
                        disabled={selectedStock === 0 || addingId === selectedProduct._id}
                        className="flex-1 h-[52px] rounded-full bg-neutral-900 text-white font-semibold text-[15px] hover:bg-black disabled:bg-neutral-200 disabled:text-neutral-500 transition flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.4)]"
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
                        onClick={(e) => removeWishlist(selectedProduct._id, e)}
                        disabled={removingId === selectedProduct._id}
                        className="h-[52px] px-6 rounded-full border border-red-200 text-red-600 font-semibold hover:bg-red-50 transition inline-flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {removingId === selectedProduct._id ? (
                          <span className="w-4 h-4 border-2 border-red-200 border-t-red-600 rounded-full animate-spin" />
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 01-2 2H9a2 2 0 01-2-2V6h10z" />
                          </svg>
                        )}
                        Remove
                      </button>
                    </div>
                    <p className="text-center text-xs text-neutral-500 flex items-center justify-center gap-1.5">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                      Secure checkout • Free shipping over ₹999
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp { from { transform: translateY(16px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </>
  );
}

export default Wishlist;
