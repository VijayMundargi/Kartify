import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import Navbar from "../../../components/navbar/Navbar";
import API from "../../../api/axios";
import toast from "react-hot-toast";

const Cart = () => {
  const navigate = useNavigate();

  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  // Track which product row has a request in flight, so we can disable
  // just that row's controls instead of the whole page.
  const [pendingIds, setPendingIds] = useState(new Set());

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
    withPending(productId, () =>
      API.put(`/cart/${productId}`, { quantity: quantity + 1 })
    );

  const decreaseQty = (productId, quantity) => {
    if (quantity <= 1) return;
    return withPending(productId, () =>
      API.put(`/cart/${productId}`, { quantity: quantity - 1 })
    );
  };

  const removeItem = (productId) =>
    withPending(productId, async () => {
      await API.delete(`/cart/${productId}`);
      toast.success("Item removed");
    });

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-neutral-50 pt-24 px-5">
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="h-9 w-48 bg-neutral-100 rounded-lg animate-pulse mb-8" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 bg-neutral-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-neutral-50 pt-24 pb-16 px-5 sm:px-8 lg:px-12">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
              Shopping Cart
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              {cart.length === 0
                ? "Your cart is empty."
                : `${cart.length} item${cart.length === 1 ? "" : "s"} in your cart`}
            </p>
          </div>

          {cart.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200 py-20 px-6 text-center">
              <ShoppingBag className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-neutral-900">
                Your cart is empty
              </h2>
              <p className="text-sm text-neutral-500 mt-1">
                Add products to continue shopping.
              </p>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 px-4 py-2.5 rounded-lg mt-5 transition-colors"
              >
                Continue Shopping
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid lg:grid-cols-3 gap-6 items-start">
              {/* Items */}
              <div className="lg:col-span-2 space-y-3">
                {cart.map((item) => {
                  const isPending = pendingIds.has(item.product._id);
                  return (
                    <div
                      key={item.product._id}
                      className={`bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 flex gap-4 sm:gap-5 transition-opacity ${
                        isPending ? "opacity-60" : ""
                      }`}
                    >
                      <img
                        src={item.product.images?.[0]?.url}
                        alt={item.product.name}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover border border-neutral-200 bg-neutral-50 shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h2 className="font-medium text-neutral-900 truncate">
                            {item.product.name}
                          </h2>
                          <p className="text-sm text-neutral-500 mt-0.5">
                            ₹{item.product.price.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 mt-3">
                          <button
                            disabled={isPending || item.quantity <= 1}
                            onClick={() => decreaseQty(item.product._id, item.quantity)}
                            className="h-8 w-8 flex items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:hover:bg-white transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-medium text-neutral-900">
                            {item.quantity}
                          </span>
                          <button
                            disabled={isPending}
                            onClick={() => increaseQty(item.product._id, item.quantity)}
                            className="h-8 w-8 flex items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col items-end justify-between shrink-0">
                        <p className="font-semibold text-neutral-900">
                          ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                        </p>
                        <button
                          disabled={isPending}
                          onClick={() => removeItem(item.product._id)}
                          className="flex items-center gap-1 text-xs text-neutral-400 hover:text-red-600 disabled:opacity-40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary */}
              <div className="lg:sticky lg:top-24">
                <div className="bg-white rounded-2xl border border-neutral-200 p-6">
                  <h2 className="text-base font-semibold text-neutral-900 mb-5">
                    Order Summary
                  </h2>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between text-neutral-600">
                      <span>Items</span>
                      <span className="text-neutral-900">{cart.length}</span>
                    </div>
                    <div className="flex justify-between text-neutral-600">
                      <span>Shipping</span>
                      <span className="text-emerald-600 font-medium">Free</span>
                    </div>
                  </div>

                  <div className="h-px bg-neutral-100 my-5" />

                  <div className="flex justify-between items-baseline mb-6">
                    <span className="font-medium text-neutral-900">Total</span>
                    <span className="text-xl font-semibold text-neutral-900">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <button
                    onClick={() => navigate("/checkout")}
                    className="w-full flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 py-3 rounded-lg transition-colors"
                  >
                    Proceed to Checkout
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <Link
                    to="/shop"
                    className="block text-center mt-4 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
                  >
                    Continue Shopping
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
};

export default Cart;