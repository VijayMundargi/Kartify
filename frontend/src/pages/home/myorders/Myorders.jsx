import React, { useEffect, useRef, useState } from "react";
import {
  MapPin,
  CreditCard,
  Package,
  ChevronRight,
  ChevronDown,
  RotateCw,
  X,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";

const MY_ORDERS_ENDPOINT = "/order/my-orders";
const POLL_INTERVAL = 15000;

const STATUS_STEPS = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  Confirmed: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200",
  Processing: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200",
  Shipped: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200",
  Delivered: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  Cancelled: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
};

const paymentStatusStyles = {
  Paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  Pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  Failed: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
};

const paymentMethodLabels = {
  COD: "Cash on Delivery",
  UPI: "UPI",
  CARD: "Credit / Debit Card",
};

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusTracker({ status }) {
  if (status === "Cancelled") {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-red-700">
        <span className="h-2 w-2 rounded-full bg-red-500" />
        This order was cancelled
      </div>
    );
  }

  const currentIndex = STATUS_STEPS.indexOf(status);

  return (
    <div className="flex items-center w-full">
      {STATUS_STEPS.map((step, i) => {
        const done = i <= currentIndex;
        const isLast = i === STATUS_STEPS.length - 1;
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                className={`h-2.5 w-2.5 rounded-full ring-4 transition-colors ${
                  done
                    ? "bg-neutral-900 ring-neutral-900/10"
                    : "bg-neutral-200 ring-transparent"
                }`}
              />
              <span
                className={`text-[11px] whitespace-nowrap transition-colors ${
                  done ? "text-neutral-900 font-medium" : "text-neutral-400"
                }`}
              >
                {step}
              </span>
            </div>
            {!isLast && (
              <div
                className={`flex-1 h-px mx-2 -mt-4 transition-colors ${
                  i < currentIndex ? "bg-neutral-900" : "bg-neutral-200"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function CancelConfirmDialog({ orderId, cancelling, onConfirm, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="shrink-0 w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-neutral-900">Cancel this order?</h3>
            <p className="text-sm text-neutral-500 mt-1 leading-relaxed">
              This action can't be undone. Your order will be marked as
              cancelled immediately.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            disabled={cancelling}
            className="flex-1 text-sm font-medium text-neutral-700 px-4 py-2.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors disabled:opacity-50"
          >
            Keep order
          </button>
          <button
            onClick={() => onConfirm(orderId)}
            disabled={cancelling}
            className="flex-1 text-sm font-medium text-white bg-red-600 px-4 py-2.5 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {cancelling ? "Cancelling..." : "Yes, cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}

// NEW: expanded detail panel shown inside a table row when the order
// is expanded — reuses the same info that used to live in the full
// card (items, address, payment, tracker, cancel action).
function OrderDetails({ order, onRequestCancel }) {
  const items = order.items ?? [];

  return (
    <div className="bg-neutral-50/70 border-t border-neutral-100">
      {/* Items */}
      <div className="px-6 py-5 divide-y divide-neutral-100">
        {items.map((item) => (
          <div
            key={item.product?._id ?? item._id}
            className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
          >
            <img
              src={item.product?.images?.[0]?.url}
              alt={item.product?.name ?? "Product"}
              className="w-14 h-14 rounded-lg border border-neutral-200 object-cover bg-white shrink-0"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-neutral-900 truncate text-sm">
                {item.product?.name ?? "Product unavailable"}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Qty {item.quantity} · ₹{item.price} each
              </p>
            </div>
            <p className="font-semibold text-neutral-900 shrink-0 text-sm">
              ₹{(item.price * item.quantity).toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {/* Address + Payment */}
      <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 border-t border-neutral-100 bg-white">
        <div className="px-6 py-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-400 uppercase tracking-wide mb-2">
            <MapPin className="w-3.5 h-3.5" />
            Shipping address
          </div>
          <div className="text-sm text-neutral-700 leading-relaxed">
            <p className="font-medium text-neutral-900">
              {order.shippingAddress?.fullName}
            </p>
            <p>{order.shippingAddress?.phone}</p>
            <p>
              {order.shippingAddress?.street}
              {order.shippingAddress?.addressLine2
                ? `, ${order.shippingAddress.addressLine2}`
                : ""}
            </p>
            <p>
              {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
              {order.shippingAddress?.pincode}
            </p>
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-400 uppercase tracking-wide mb-2">
            <CreditCard className="w-3.5 h-3.5" />
            Payment
          </div>
          <p className="text-sm text-neutral-700">
            {paymentMethodLabels[order.paymentMethod] || order.paymentMethod}
          </p>
          <span
            className={`inline-block mt-2 text-[11px] font-medium px-2 py-0.5 rounded-full ${
              paymentStatusStyles[order.paymentStatus] ||
              "bg-neutral-100 text-neutral-600 ring-1 ring-inset ring-neutral-200"
            }`}
          >
            {order.paymentStatus}
          </span>
        </div>
      </div>

      {/* Tracker */}
      <div className="px-6 py-6 border-t border-neutral-100 bg-white">
        <StatusTracker status={order.orderStatus} />
      </div>

      {/* Cancel action */}
      {order.orderStatus === "Pending" && (
        <div className="flex justify-end px-6 py-4 border-t border-neutral-100 bg-white">
          <button
            onClick={() => onRequestCancel(order._id)}
            className="text-sm font-medium text-red-600 hover:text-white hover:bg-red-600 px-4 py-2 rounded-lg border border-red-200 hover:border-red-600 transition-colors"
          >
            Cancel order
          </button>
        </div>
      )}
    </div>
  );
}

// NEW: single table row for an order — collapsed by default, click
// anywhere on the row (or the chevron) to expand/collapse details.
function OrderRow({ order, isUpdated, isExpanded, onToggle, onRequestCancel }) {
  const itemCount = order.items?.length ?? 0;

  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer border-b border-neutral-100 transition-colors ${
          isExpanded ? "bg-neutral-50" : "bg-white hover:bg-neutral-50"
        } ${isUpdated ? "ring-1 ring-inset ring-emerald-200" : ""}`}
      >
        <td className="pl-5 pr-2 py-4 w-8">
          <ChevronDown
            className={`w-4 h-4 text-neutral-400 transition-transform duration-200 ${
              isExpanded ? "rotate-180" : ""
            }`}
          />
        </td>

        <td className="px-3 py-4">
          <div className="flex items-center gap-2">
            <span className="font-medium text-neutral-900 text-sm">
              #{order._id.slice(-6).toUpperCase()}
            </span>
            {isUpdated && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                Updated
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {formatDate(order.createdAt)}
          </p>
        </td>

        <td className="px-3 py-4 hidden sm:table-cell">
          <span className="text-sm text-neutral-600">
            {itemCount} item{itemCount === 1 ? "" : "s"}
          </span>
        </td>

        <td className="px-3 py-4 hidden md:table-cell">
          <span className="text-sm text-neutral-600">
            {paymentMethodLabels[order.paymentMethod] || order.paymentMethod}
          </span>
        </td>

        <td className="px-3 py-4">
          <span
            className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap ${
              statusStyles[order.orderStatus] ||
              "bg-neutral-100 text-neutral-600 ring-1 ring-inset ring-neutral-200"
            }`}
          >
            {order.orderStatus}
          </span>
        </td>

        <td className="px-3 py-4 text-right">
          <span className="font-semibold text-neutral-900 text-sm">
            ₹{order.totalAmount?.toLocaleString("en-IN")}
          </span>
        </td>

        <td className="pl-3 pr-5 py-4 w-8 text-right">
          <ChevronRight className="w-4 h-4 text-neutral-300 sm:hidden" />
        </td>
      </tr>

      {isExpanded && (
        <tr>
          <td colSpan={7} className="p-0">
            <OrderDetails order={order} onRequestCancel={onRequestCancel} />
          </td>
        </tr>
      )}
    </>
  );
}

// NEW: skeleton row matching the table's column structure.
function OrderRowSkeleton() {
  return (
    <tr className="border-b border-neutral-100 animate-pulse">
      <td className="pl-5 pr-2 py-4">
        <div className="w-4 h-4 bg-neutral-100 rounded" />
      </td>
      <td className="px-3 py-4">
        <div className="h-4 w-20 bg-neutral-200 rounded mb-1.5" />
        <div className="h-3 w-16 bg-neutral-100 rounded" />
      </td>
      <td className="px-3 py-4 hidden sm:table-cell">
        <div className="h-4 w-14 bg-neutral-100 rounded" />
      </td>
      <td className="px-3 py-4 hidden md:table-cell">
        <div className="h-4 w-24 bg-neutral-100 rounded" />
      </td>
      <td className="px-3 py-4">
        <div className="h-5 w-20 bg-neutral-100 rounded-full" />
      </td>
      <td className="px-3 py-4 text-right">
        <div className="h-4 w-16 bg-neutral-200 rounded ml-auto" />
      </td>
      <td className="pl-3 pr-5 py-4" />
    </tr>
  );
}

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatedIds, setUpdatedIds] = useState(new Set());
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  // NEW: which order row is currently expanded (single-expand at a time)
  const [expandedId, setExpandedId] = useState(null);
  const prevStatusRef = useRef({}); // orderId -> last known status

  const fetchOrders = async (isBackgroundRefresh = false) => {
    if (!isBackgroundRefresh) setLoading(true);
    setError(null);
    try {
      const { data } = await API.get(MY_ORDERS_ENDPOINT);
      const fresh = data.orders || data || [];

      const changed = new Set();
      fresh.forEach((o) => {
        const prev = prevStatusRef.current[o._id];
        if (prev && prev !== o.orderStatus) changed.add(o._id);
        prevStatusRef.current[o._id] = o.orderStatus;
      });

      setOrders(fresh);
      if (changed.size > 0) {
        setUpdatedIds(changed);
        setTimeout(() => setUpdatedIds(new Set()), 5000);
      }
    } catch (err) {
      console.error(err);
      setError("Couldn't load your orders.");
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (id) => {
    try {
      setCancelling(true);
      await API.put(`/order/cancel/${id}`);
      toast.success("Order cancelled");
      setCancelTargetId(null);
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId((cur) => (cur === id ? null : id));
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16 sm:px-8 lg:px-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
                My Orders
              </h1>
              <p className="text-sm text-neutral-500 mt-1">
                {loading
                  ? "Loading…"
                  : `${orders.length} order${orders.length === 1 ? "" : "s"}`}
              </p>
            </div>
            {!loading && (
              <button
                onClick={() => fetchOrders()}
                className="flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900 px-3 py-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            )}
          </div>

          {error && (
            <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
              {error}
              <button
                onClick={() => fetchOrders()}
                className="font-medium underline shrink-0 ml-3 hover:no-underline"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && orders.length === 0 && !error ? (
            <div className="bg-white rounded-2xl border border-neutral-200 py-20 px-6 text-center">
              <div className="w-14 h-14 rounded-full bg-neutral-50 flex items-center justify-center mx-auto mb-4">
                <Package className="w-6 h-6 text-neutral-300" />
              </div>
              <p className="text-sm font-medium text-neutral-900">No orders yet</p>
              <p className="text-sm text-neutral-500 mt-1">
                Items you order will show up here.
              </p>
              
               <a href="/products"
                className="inline-flex items-center gap-1 text-sm font-medium text-neutral-900 mt-4 hover:gap-1.5 transition-all"
              >
                Start shopping
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-neutral-50/80 border-b border-neutral-200">
                      <th className="pl-5 pr-2 py-3 w-8"></th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wide">
                        Order
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wide hidden sm:table-cell">
                        Items
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wide hidden md:table-cell">
                        Payment
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wide">
                        Status
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wide">
                        Total
                      </th>
                      <th className="pl-3 pr-5 py-3 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? Array.from({ length: 4 }).map((_, i) => (
                          <OrderRowSkeleton key={i} />
                        ))
                      : orders.map((order) => (
                          <OrderRow
                            key={order._id}
                            order={order}
                            isUpdated={updatedIds.has(order._id)}
                            isExpanded={expandedId === order._id}
                            onToggle={() => toggleExpand(order._id)}
                            onRequestCancel={setCancelTargetId}
                          />
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {cancelTargetId && (
        <CancelConfirmDialog
          orderId={cancelTargetId}
          cancelling={cancelling}
          onConfirm={cancelOrder}
          onClose={() => !cancelling && setCancelTargetId(null)}
        />
      )}
    </>
  );
}

export default MyOrders;