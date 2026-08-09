import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck, ShieldCheck, Tag, X, AlertTriangle } from "lucide-react";
import Navbar from "../../../components/navbar/Navbar";
import API from "../../../api/axios";
import toast from "react-hot-toast";

const FREE_SHIPPING_THRESHOLD = 999;

/**
 * Renders a confirmation dialog for removing an item.
 * @param {Object} props - Modal configuration and event handlers.
 * @param {boolean} props.open - Whether the dialog is visible.
 * @param {Function} props.onClose - Called when the dialog is dismissed.
 * @param {Function} props.onConfirm - Called when removal is confirmed.
 * @param {boolean} props.loading - Whether removal is in progress.
 * @param {string} props.title - Dialog title.
 * @param {string} props.message - Dialog message.
 * @return {JSX.Element|null} The confirmation dialog when open, otherwise null.
 */
function ConfirmModal({ open, onClose, onConfirm, loading, title, message }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => (document.body.style.overflow = "unset");
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]" />
      <div className="relative w-full max-w-[420px] bg-white rounded-[24px] shadow-2xl p-6 sm:p-7 animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200 transition">
          <X className="w-4 h-4" />
        </button>
        <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 grid place-items-center mb-4">
          <AlertTriangle className="w-6 h-6 text-red-600" />
        </div>
        <h3 className="text-lg font-bold text-neutral-900">{title}</h3>
        <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">{message}</p>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} disabled={loading} className="flex-1 h-11 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50 disabled:opacity-50 transition">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 h-11 rounded-full bg-red-600 text-white font-semibold text-sm hover:bg-red-700 disabled:opacity-60 flex items-center justify-center gap-2 transition"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {loading ? "Removing..." : "Remove"}
          </button>
        </div>
      </div>
    </div>
  );
}

const Cart = () => {
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingIds, setPendingIds] = useState(new Set());

  // single modal state
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/cart");
      setCart(data.cart?.items || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load cart");
    } finally {
      setLoading(false);
    }
  };

  const withPending = async (productId, fn) => {
    setPendingIds((cur) => new Set(cur).add(productId));
    try {
      await fn();
      await fetchCart();
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally {
      setPendingIds((cur) => {
        const next = new Set(cur);
        next.delete(productId);
        return next;
      });
    }
  };

  const increaseQty = (productId, quantity) =>
    withPending(productId, () => API.put(`/cart/${productId}`, { quantity: quantity + 1 }));

  const decreaseQty = (productId, quantity) => {
    if (quantity <= 1) return;
    return withPending(productId, () => API.put(`/cart/${productId}`, { quantity: quantity - 1 }));
  };

  const confirmRemove = async () => {
    if (!itemToDelete) return;
    const productId = itemToDelete.product._id;
    try {
      setDeleting(true);
      setPendingIds((cur) => new Set(cur).add(productId));
      await API.delete(`/cart/${productId}`);
      toast.success("Item removed");
      setItemToDelete(null);
      await fetchCart();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove item");
    } finally {
      setDeleting(false);
      setPendingIds((cur) => {
        const next = new Set(cur);
        next.delete(productId);
        return next;
      });
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-8">
            <div className="h-8 w-56 bg-neutral-200 rounded-full animate-pulse mb-2" />
            <div className="h-4 w-40 bg-neutral-100 rounded-full animate-pulse mb-8" />
            <div className="grid lg:grid-cols-[1.7fr_0.9fr] gap-6">
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-28 bg-white border border-neutral-200 rounded-[24px] animate-pulse" />
                ))}
              </div>
              <div className="h-[320px] bg-white border border-neutral-200 rounded-[24px] animate-pulse" />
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
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight text-neutral-900 leading-none flex items-center gap-3">
                  Shopping Cart
                  {cart.length > 0 && (
                    <span className="px-3 py-1 rounded-full bg-neutral-900 text-white text-sm font-bold">{itemCount}</span>
                  )}
                </h1>
                <p className="text-sm text-neutral-500 mt-2">
                  {cart.length === 0 ? "Your cart is empty." : `${cart.length} ${cart.length === 1 ? "product" : "products"} • ${itemCount} ${itemCount === 1 ? "item" : "items"} total`}
                </p>
              </div>
              {cart.length > 0 && (
                <Link to="/shop" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900">
                  Continue Shopping <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {/* Free shipping progress */}
            {cart.length > 0 && (
              <div className={`mt-6 p-4 rounded-2xl border flex items-center gap-4 ${remainingForFree === 0 ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
                <div className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${remainingForFree === 0 ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"}`}>
                  <Truck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  {remainingForFree === 0 ? (
                    <p className="text-sm font-semibold text-emerald-800">You’ve unlocked free shipping! 🎉</p>
                  ) : (
                    <p className="text-sm font-medium text-amber-900">
                      Add <span className="font-bold">₹{remainingForFree.toLocaleString("en-IN")}</span> more for free shipping
                    </p>
                  )}
                  <div className="mt-2 h-1.5 bg-white/60 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-700 ${remainingForFree === 0 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${freeShippingProgress}%` }} />
                  </div>
                </div>
                <span className={`hidden sm:block text-xs font-bold px-2.5 py-1 rounded-full border ${remainingForFree === 0 ? "bg-emerald-500 text-white border-emerald-600" : "bg-white text-amber-700 border-amber-200"}`}>
                  {Math.round(freeShippingProgress)}%
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-8">
          {cart.length === 0 ? (
            <div className="bg-white rounded-[24px] border border-neutral-200 py-16 px-6 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-neutral-50 border border-neutral-200 grid place-items-center mx-auto mb-4">
                <ShoppingBag className="w-7 h-7 text-neutral-400" />
              </div>
              <h2 className="text-lg font-bold text-neutral-900">Your cart is empty</h2>
              <p className="text-sm text-neutral-500 mt-1 max-w-sm mx-auto">Looks like you haven’t added anything yet. Discover our curated collection.</p>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 mt-6 px-7 py-3 rounded-full bg-neutral-900 text-white text-sm font-semibold hover:bg-black transition shadow-lg"
              >
                Continue Shopping <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid lg:grid-cols-[1.7fr_0.9fr] gap-6 items-start">
              {/* Items */}
              <div className="space-y-3">
                {cart.map((item) => {
                  const isPending = pendingIds.has(item.product._id);
                  return (
                    <div
                      key={item.product._id}
                      className={`group bg-white rounded-[24px] border border-neutral-200 p-4 sm:p-5 flex gap-4 sm:gap-5 transition-all hover:border-neutral-300 hover:shadow-sm ${isPending ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      <Link to={`/product/${item.product._id}`} className="shrink-0">
                        <img
                          src={item.product.images?.[0]?.url || "https://via.placeholder.com/200?text=—"}
                          alt={item.product.name}
                          className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border border-neutral-200 bg-neutral-50 group-hover:scale-[1.02] transition"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                        <div>
                          <Link to={`/product/${item.product._id}`} className="font-semibold text-neutral-900 text-[15px] leading-tight hover:underline line-clamp-2">
                            {item.product.name}
                          </Link>
                          <p className="text-sm text-neutral-500 mt-1">₹{item.product.price.toLocaleString("en-IN")} each</p>
                          {item.product.stock !== undefined && item.product.stock < 10 && (
                            <span className="inline-block mt-1.5 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              Only {item.product.stock} left
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 mt-4">
                          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-neutral-50 border border-neutral-200">
                            <button
                              disabled={isPending || item.quantity <= 1}
                              onClick={() => decreaseQty(item.product._id, item.quantity)}
                              className="w-8 h-8 rounded-full bg-white border border-neutral-200 grid place-items-center hover:border-neutral-900 disabled:opacity-40 transition"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-10 text-center text-sm font-bold text-neutral-900">{item.quantity}</span>
                            <button
                              disabled={isPending}
                              onClick={() => increaseQty(item.product._id, item.quantity)}
                              className="w-8 h-8 rounded-full bg-white border border-neutral-200 grid place-items-center hover:border-neutral-900 disabled:opacity-40 transition"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-xs text-neutral-500 hidden sm:block">• In stock</span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end justify-between shrink-0">
                        <p className="font-bold text-neutral-900 text-[16px]">₹{(item.product.price * item.quantity).toLocaleString("en-IN")}</p>
                        <button
                          disabled={isPending}
                          onClick={() => setItemToDelete(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-neutral-200 bg-white text-neutral-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-neutral-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Secure checkout
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-neutral-200">
                    <Truck className="w-3.5 h-3.5" /> Fast delivery
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-neutral-200">
                    <Tag className="w-3.5 h-3.5" /> Easy returns
                  </span>
                </div>
              </div>

              {/* Summary */}
              <div className="lg:sticky lg:top-24">
                <div className="bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-neutral-100">
                    <h2 className="font-bold text-neutral-900">Order Summary</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">Price details</p>
                  </div>

                  <div className="px-6 py-5 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Subtotal ({itemCount} items)</span>
                      <span className="font-medium text-neutral-900">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Shipping</span>
                      <span className="font-semibold text-emerald-600">Free</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Tax</span>
                      <span className="text-neutral-600">Calculated at checkout</span>
                    </div>
                  </div>

                  <div className="mx-6 h-px bg-neutral-100" />

                  <div className="px-6 py-5">
                    <div className="flex justify-between items-baseline">
                      <span className="font-bold text-neutral-900">Total</span>
                      <span className="text-2xl font-bold tracking-tight text-neutral-900">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">Inclusive of all taxes where applicable</p>

                    <button
                      onClick={() => navigate("/checkout")}
                      className="w-full mt-5 h-12 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black transition shadow-lg flex items-center justify-center gap-2"
                    >
                      Proceed to Checkout <ArrowRight className="w-4 h-4" />
                    </button>

                    <Link to="/shop" className="block text-center mt-3 text-sm font-medium text-neutral-600 hover:text-neutral-900 transition">
                      Continue Shopping
                    </Link>

                    <div className="mt-5 p-3 rounded-2xl bg-neutral-50 border border-neutral-200 flex gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <p className="text-xs leading-relaxed text-neutral-600">
                        <b className="text-neutral-900">100% Purchase Protection.</b> Easy 30-day returns & secure payment with UPI, Card & COD.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── SINGLE MODAL ── */}
      <ConfirmModal
        open={!!itemToDelete}
        onClose={() => !deleting && setItemToDelete(null)}
        onConfirm={confirmRemove}
        loading={deleting}
        title="Remove item?"
        message={`Remove "${itemToDelete?.product.name}" from your cart? You can add it back anytime from the shop.`}
      />

      <style>{`
        @keyframes slideUp { from { transform: translateY(12px); opacity:0 } to { transform: translateY(0); opacity:1 } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
      `}</style>
    </>
  );
};

export default Cart;
