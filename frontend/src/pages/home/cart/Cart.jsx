import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, X } from "lucide-react";
import Navbar from "../../../components/navbar/Navbar";
import API from "../../../api/axios.js";
import toast from "react-hot-toast";

const FREE_SHIPPING_THRESHOLD = 999;


function ConfirmModal({ open, onClose, onConfirm, loading, title, description }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div onClick={onClose} className="absolute inset-0 bg-black/50" />
      
      {/* Content */}
      <div className="relative w-full max-w-md rounded-lg border border-gray-200 bg-white shadow-xl">
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-[15px] font-semibold text-gray-900">{title}</h3>
              <p className="mt-1.5 text-[13px] leading-5 text-gray-500">{description}</p>
            </div>
            <button
              onClick={onClose}
              className="grid h-7 w-7 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"
            >
              <X className="h-3.5 w-3.5 text-gray-500" />
            </button>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <button
              onClick={onClose}
              disabled={loading}
              className="inline-flex h-9 items-center justify-center rounded-md border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="inline-flex h-9 min-w-[96px] items-center justify-center gap-1.5 rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Removing...
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </>
              )}
            </button>
          </div>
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

  // SINGLE modal state for whole page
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

  // FIXED: correct API syntax
  const increaseQty = (productId, quantity) =>
    withPending(productId, () => API.put(`/cart/${productId}`, { quantity: quantity + 1 }));

  const decreaseQty = (productId, quantity) => {
    if (quantity <= 1) return;
    return withPending(productId, () => API.put(`/cart/${productId}`, { quantity: quantity - 1 }));
  };

  // FIXED: correct API syntax
  const confirmRemove = async () => {
    if (!itemToDelete) return;
    const productId = itemToDelete.product._id;
    try {
      setDeleting(true);
      setPendingIds((cur) => new Set(cur).add(productId));
      await API.delete(`/cart/${productId}`);
      toast.success("Item removed from cart");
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

  const subtotal = cart.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gray-50 pt-[64px]">
          <div className="mx-auto max-w-7xl px-6 py-8">
            <div className="h-7 w-40 animate-pulse rounded bg-gray-200" />
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-lg border border-gray-200 bg-white" />
                ))}
              </div>
              <div className="h-[300px] animate-pulse rounded-lg border border-gray-200 bg-white" />
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        {/* Page Header */}
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-6">
            <div className="flex items-center gap-2 text-[12px] text-gray-500">
              <Link to="/shop" className="hover:text-gray-900">Shop</Link>
              <span>/</span>
              <span className="text-gray-900">Cart</span>
            </div>

            <div className="mt-3 flex items-end justify-between">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight text-gray-900">
                  Shopping Cart <span className="ml-2 text-[13px] font-normal text-gray-500">({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
                </h1>
                <p className="mt-1 text-[13px] text-gray-500">
                  {cart.length === 0 ? "No items in cart" : `${cart.length} products • All items are reserved for 30 minutes`}
                </p>
              </div>
              {cart.length > 0 && (
                <Link to="/shop" className="hidden items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 sm:inline-flex">
                  Continue Shopping <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {/* Free shipping - Business minimal progress */}
            {cart.length > 0 && (
              <div className="mt-5 rounded-lg border border-gray-200 bg-white p-3">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-[13px] text-gray-700">
                    {remainingForFree === 0 ? (
                      <span className="font-medium text-gray-900">You qualify for free shipping</span>
                    ) : (
                      <>
                        Add <span className="font-semibold text-gray-900">₹{remainingForFree.toLocaleString("en-IN")}</span> more to qualify for free shipping
                      </>
                    )}
                  </p>
                  <span className="text-[11px] font-medium text-gray-500">{Math.round(freeShippingProgress)}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-gray-900 transition-all duration-500"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-6 py-8">
          {cart.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white px-6 py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-lg border border-gray-200 bg-gray-50">
                <ShoppingBag className="h-5 w-5 text-gray-400" />
              </div>
              <h2 className="mt-4 text-[15px] font-semibold text-gray-900">Your cart is empty</h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] text-gray-500">
                Start adding products to your cart. Orders over ₹999 ship free.
              </p>
              <Link
                to="/shop"
                className="mt-6 inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-gray-900 px-5 text-sm font-medium text-white hover:bg-black"
              >
                Browse Products <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              {/* Items List - Business Table Style */}
              <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                <div className="hidden border-b border-gray-200 bg-gray-50 px-5 py-3 sm:flex">
                  <div className="grid w-full grid-cols-[1fr_100px_120px] gap-4 text-[11px] font-medium uppercase tracking-wide text-gray-500">
                    <span>Product</span>
                    <span className="text-center">Quantity</span>
                    <span className="text-right">Total</span>
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {cart.map((item) => {
                    const isPending = pendingIds.has(item.product._id);
                    return (
                      <div key={item.product._id} className={`px-5 py-4 ${isPending ? "opacity-50" : ""}`}>
                        <div className="grid gap-4 sm:grid-cols-[1fr_100px_120px] sm:items-center">
                          {/* Product Info */}
                          <div className="flex gap-4">
                            <Link to={`/product/${item.product._id}`} className="shrink-0">
                              <img
                                src={item.product.images?.[0]?.url || "https://via.placeholder.com/200"}
                                alt={item.product.name}
                                className="h-20 w-20 rounded-md border border-gray-200 bg-gray-50 object-cover"
                              />
                            </Link>
                            <div className="min-w-0">
                              <Link to={`/product/${item.product._id}`} className="line-clamp-2 text-[14px] font-medium leading-5 text-gray-900 hover:underline">
                                {item.product.name}
                              </Link>
                              <p className="mt-1 text-[12px] text-gray-500">₹{item.product.price.toLocaleString("en-IN")} / unit</p>
                              {item.product.stock < 10 && (
                                <p className="mt-1 text-[11px] font-medium text-amber-600">Only {item.product.stock} left in stock</p>
                              )}
                              <button
                                onClick={() => setItemToDelete(item)}
                                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-gray-500 hover:text-red-600"
                              >
                                <Trash2 className="h-3 w-3" /> Remove
                              </button>
                            </div>
                          </div>

                          {/* Qty */}
                          <div className="flex items-center justify-between sm:justify-center">
                            <span className="text-[12px] text-gray-500 sm:hidden">Qty</span>
                            <div className="inline-flex items-center rounded-md border border-gray-200">
                              <button
                                disabled={isPending || item.quantity <= 1}
                                onClick={() => decreaseQty(item.product._id, item.quantity)}
                                className="grid h-8 w-8 place-items-center hover:bg-gray-50 disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-10 text-center text-[13px] font-medium">{item.quantity}</span>
                              <button
                                disabled={isPending}
                                onClick={() => increaseQty(item.product._id, item.quantity)}
                                className="grid h-8 w-8 place-items-center hover:bg-gray-50 disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Total */}
                          <div className="flex items-center justify-between sm:justify-end">
                            <span className="text-[12px] text-gray-500 sm:hidden">Total</span>
                            <span className="text-[14px] font-semibold text-gray-900">
                              ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              
              <div className="lg:sticky lg:top-20">
                <div className="rounded-lg border border-gray-200 bg-white">
                  <div className="border-b border-gray-200 px-5 py-4">
                    <h2 className="text-[14px] font-semibold text-gray-900">Order Summary</h2>
                  </div>

                  <div className="space-y-3 px-5 py-4 text-[13px]">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({itemCount} items)</span>
                      <span className="font-medium text-gray-900">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Shipping</span>
                      <span className="font-medium text-emerald-600">Free</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Estimated Tax</span>
                      <span>Calculated at checkout</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 px-5 py-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-gray-900">Total Payable</span>
                      <span className="text-[18px] font-semibold tracking-tight text-gray-900">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>

                    <button
                      onClick={() => navigate("/checkout")}
                      className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-gray-900 text-sm font-medium text-white hover:bg-black"
                    >
                      Proceed to Checkout <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="mt-3 text-center text-[11px] leading-4 text-gray-500">
                      By placing your order, you agree to our Terms and Privacy Policy.
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-[11px] leading-4 text-gray-600">
                  <span className="font-medium text-gray-900">Business Account:</span> GST invoice available. Net 30 payment terms for verified businesses.
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      
      <ConfirmModal
        open={!!itemToDelete}
        onClose={() => !deleting && setItemToDelete(null)}
        onConfirm={confirmRemove}
        loading={deleting}
        title="Remove item from cart?"
        description={`Are you sure you want to remove "${itemToDelete?.product.name}"? This action can be undone by adding it again from the shop.`}
      />
    </>
  );
};

export default Cart;
