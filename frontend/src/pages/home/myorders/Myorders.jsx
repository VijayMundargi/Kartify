import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  MapPin,
  CreditCard,
  Package,
  ChevronRight,
  ChevronDown,
  RotateCw,
  X,
  AlertTriangle,
  Search,
  Truck,
  Clock3,
  CheckCircle2,
  ShoppingBag,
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

/**
 * Formats a date using the Indian English locale.
 * @param {string} dateStr - The date value to format.
 * @return {string} The formatted date with a numeric day, abbreviated month, and numeric year.
 */
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Displays an order's cancellation notice or progress through its fulfillment stages.
 * @param {{status: string}} props - The order status to display.
 * @returns {JSX.Element} The status tracker or cancellation notice.
 */
function StatusTracker({ status }) {
  if (status === "Cancelled") {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-red-700 bg-red-50 border border-red-100 rounded-full px-4 py-2 w-fit">
        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
        This order was cancelled
      </div>
    );
  }
  const currentIndex = STATUS_STEPS.indexOf(status);
  return (
    <div className="flex items-center w-full gap-0">
      {STATUS_STEPS.map((step, i) => {
        const done = i <= currentIndex;
        const isLast = i === STATUS_STEPS.length - 1;
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                className={`h-8 w-8 rounded-full grid place-items-center border-2 transition-all ${
                  done
                    ? "bg-neutral-900 border-neutral-900 text-white shadow-sm"
                    : "bg-white border-neutral-200 text-neutral-400"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
                )}
              </div>
              <span
                className={`text-[11px] whitespace-nowrap ${
                  done ? "text-neutral-900 font-semibold" : "text-neutral-400 font-medium"
                }`}
              >
                {step}
              </span>
            </div>
            {!isLast && (
              <div
                className={`flex-1 h-[2px] mx-1 sm:mx-2 mb-6 rounded-full transition-colors ${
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

// ── SINGLE REUSABLE MODAL ──
// This ONE modal is reused for every order (details + cancel confirm)
/**
 * Displays responsive modal content with backdrop and close controls.
 * @param {Object} props - Modal properties.
 * @param {boolean} props.open - Whether the modal is visible.
 * @param {Function} props.onClose - Called when the backdrop or close button is clicked.
 * @param {React.ReactNode} props.children - Content rendered inside the modal.
 */
function AppModal({ open, onClose, children }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => (document.body.style.overflow = "unset");
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]"
      />
      <div className="relative w-full sm:max-w-[720px] bg-white sm:rounded-[24px] rounded-t-[24px] max-h-[92vh] sm:max-h-[86vh] overflow-hidden shadow-2xl animate-[slideUp_0.35s_cubic-bezier(0.16,1,0.3,1)] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 grid place-items-center hover:bg-neutral-50 transition shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

/**
 * Displays detailed information for an order, including its status, items, shipping address, payment details, and available actions.
 * @param {Object} order - The order to display.
 * @param {Function} onRequestCancel - Handles a request to cancel the order.
 * @param {Function} onClose - Closes the details view.
 * @returns {JSX.Element} The rendered order details content.
 */
function OrderDetailsContent({ order, onRequestCancel, onClose }) {
  const items = order.items ?? [];
  return (
    <>
      {/* Header */}
      <div className="px-6 sm:px-8 pt-8 pb-6 border-b border-neutral-100">
        <div className="flex items-center gap-3 mb-3">
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full ${statusStyles[order.orderStatus] || "bg-neutral-100 text-neutral-600"}`}
          >
            {order.orderStatus}
          </span>
          <span className="text-xs text-neutral-500">#{order._id.slice(-8).toUpperCase()} • {formatDate(order.createdAt)}</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-neutral-900">Order Details</h2>
        <p className="text-sm text-neutral-500 mt-1">
          {items.length} item{items.length !== 1 ? "s" : ""} • ₹{order.totalAmount?.toLocaleString("en-IN")}
        </p>
      </div>

      {/* Tracker */}
      <div className="px-6 sm:px-8 py-6 bg-[#FCFCF9] border-b border-neutral-100">
        <StatusTracker status={order.orderStatus} />
      </div>

      {/* Items */}
      <div className="px-6 sm:px-8 py-6">
        <h3 className="text-xs font-semibold tracking-widest uppercase text-neutral-500 mb-4">Items</h3>
        <div className="divide-y divide-neutral-100 rounded-2xl border border-neutral-200 overflow-hidden">
          {items.map((item) => (
            <div
              key={item.product?._id ?? item._id}
              className="flex items-center gap-4 p-4 bg-white"
            >
              <img
                src={item.product?.images?.[0]?.url || "https://via.placeholder.com/100?text=No+Image"}
                alt={item.product?.name ?? "Product"}
                className="w-16 h-16 rounded-xl border border-neutral-200 object-cover bg-neutral-50 shrink-0"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-neutral-900 text-sm truncate">
                  {item.product?.name ?? "Product unavailable"}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Qty {item.quantity} · ₹{item.price?.toLocaleString("en-IN")} each
                </p>
              </div>
              <p className="font-bold text-neutral-900 text-sm shrink-0">
                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Address + Payment */}
      <div className="grid sm:grid-cols-2 gap-4 px-6 sm:px-8 pb-6">
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/50 p-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase text-neutral-500 mb-3">
            <MapPin className="w-3.5 h-3.5" />
            Shipping address
          </div>
          <div className="text-sm text-neutral-700 leading-relaxed">
            <p className="font-semibold text-neutral-900">{order.shippingAddress?.fullName}</p>
            <p className="text-neutral-600">{order.shippingAddress?.phone}</p>
            <p className="mt-1">
              {order.shippingAddress?.street}
              {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}
            </p>
            <p>
              {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase text-neutral-500 mb-3">
            <CreditCard className="w-3.5 h-3.5" />
            Payment
          </div>
          <p className="text-sm font-medium text-neutral-900">
            {paymentMethodLabels[order.paymentMethod] || order.paymentMethod}
          </p>
          <span
            className={`inline-block mt-2 text-xs font-semibold px-2.5 py-1 rounded-full ${
              paymentStatusStyles[order.paymentStatus] || "bg-neutral-100 text-neutral-600 ring-1 ring-inset ring-neutral-200"
            }`}
          >
            {order.paymentStatus}
          </span>
          <div className="mt-4 pt-4 border-t border-neutral-100 flex justify-between items-center">
            <span className="text-sm text-neutral-500">Total</span>
            <span className="text-lg font-bold text-neutral-900">₹{order.totalAmount?.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="px-6 sm:px-8 pb-8 flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 h-11 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50 transition"
        >
          Close
        </button>
        {order.orderStatus === "Pending" && (
          <button
            onClick={() => onRequestCancel(order._id)}
            className="flex-1 h-11 rounded-full bg-red-600 text-white font-semibold text-sm hover:bg-red-700 transition"
          >
            Cancel Order
          </button>
        )}
      </div>
    </>
  );
}

/**
 * Renders order-cancellation confirmation controls.
 * @param {string} orderId - The identifier of the order to cancel.
 * @param {boolean} cancelling - Whether cancellation is currently in progress.
 * @param {Function} onConfirm - Called with the order identifier to confirm cancellation.
 * @param {Function} onClose - Called to dismiss the confirmation prompt.
 */
function CancelConfirmContent({ orderId, cancelling, onConfirm, onClose }) {
  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="shrink-0 w-12 h-12 rounded-2xl bg-red-50 border border-red-100 grid place-items-center">
          <AlertTriangle className="w-6 h-6 text-red-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-neutral-900">Cancel this order?</h3>
          <p className="text-sm text-neutral-500 mt-1 leading-relaxed">
            This action can't be undone. Your order will be marked as cancelled and you’ll be notified.
          </p>
        </div>
      </div>
      <div className="flex gap-3 mt-8">
        <button
          onClick={onClose}
          disabled={cancelling}
          className="flex-1 h-11 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50 transition disabled:opacity-50"
        >
          Keep order
        </button>
        <button
          onClick={() => onConfirm(orderId)}
          disabled={cancelling}
          className="flex-1 h-11 rounded-full bg-red-600 text-white font-semibold text-sm hover:bg-red-700 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {cancelling ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Cancelling...
            </>
          ) : (
            "Yes, cancel"
          )}
        </button>
      </div>
    </div>
  );
}

/**
 * Render a clickable order summary row.
 * @param {Object} order - The order to display.
 * @param {boolean} isUpdated - Whether to highlight the order as recently updated.
 * @param {Function} onView - Callback invoked with the order when the row is clicked.
 * @return {JSX.Element} The rendered order row.
 */
function OrderRow({ order, isUpdated, onView }) {
  const itemCount = order.items?.length ?? 0;
  return (
    <tr
      onClick={() => onView(order)}
      className={`group cursor-pointer border-b border-neutral-100 transition-colors bg-white hover:bg-neutral-50/80 ${isUpdated ? "ring-1 ring-inset ring-emerald-200" : ""}`}
    >
      <td className="pl-5 pr-3 py-4">
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 overflow-hidden shrink-0">
            <img
              src={order.items?.[0]?.product?.images?.[0]?.url || "https://via.placeholder.com/100?text=—"}
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-neutral-900 text-sm">#{order._id.slice(-6).toUpperCase()}</span>
              {isUpdated && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500 text-white animate-pulse">
                  Updated
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1">
              <Clock3 className="w-3 h-3" /> {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-4 hidden sm:table-cell">
        <span className="inline-flex items-center gap-1.5 text-sm text-neutral-700 bg-neutral-50 border border-neutral-200 px-2.5 py-1 rounded-full">
          <ShoppingBag className="w-3.5 h-3.5 text-neutral-500" />
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </td>
      <td className="px-3 py-4 hidden md:table-cell">
        <span className="text-sm text-neutral-600">{paymentMethodLabels[order.paymentMethod] || order.paymentMethod}</span>
      </td>
      <td className="px-3 py-4">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${statusStyles[order.orderStatus] || "bg-neutral-100 text-neutral-600"}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${order.orderStatus === "Cancelled" ? "bg-red-500" : order.orderStatus === "Delivered" ? "bg-emerald-500" : "bg-neutral-900"}`} />
          {order.orderStatus}
        </span>
      </td>
      <td className="px-3 py-4 text-right">
        <span className="font-bold text-neutral-900 text-sm">₹{order.totalAmount?.toLocaleString("en-IN")}</span>
      </td>
      <td className="pl-3 pr-5 py-4 w-10 text-right">
        <span className="w-8 h-8 rounded-full border border-neutral-200 bg-white group-hover:bg-neutral-900 group-hover:text-white group-hover:border-neutral-900 grid place-items-center transition">
          <ChevronRight className="w-4 h-4" />
        </span>
      </td>
    </tr>
  );
}

/**
 * Renders an animated placeholder row while orders are loading.
 * @returns {JSX.Element} The loading placeholder row.
 */
function OrderRowSkeleton() {
  return (
    <tr className="border-b border-neutral-100 animate-pulse">
      <td className="pl-5 pr-3 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-neutral-100 rounded-xl hidden sm:block" />
          <div>
            <div className="h-4 w-20 bg-neutral-200 rounded mb-1.5" />
            <div className="h-3 w-16 bg-neutral-100 rounded" />
          </div>
        </div>
      </td>
      <td className="px-3 py-4 hidden sm:table-cell"><div className="h-6 w-20 bg-neutral-100 rounded-full" /></td>
      <td className="px-3 py-4 hidden md:table-cell"><div className="h-4 w-20 bg-neutral-100 rounded" /></td>
      <td className="px-3 py-4"><div className="h-6 w-24 bg-neutral-100 rounded-full" /></td>
      <td className="px-3 py-4"><div className="h-4 w-16 bg-neutral-200 rounded ml-auto" /></td>
      <td className="pl-3 pr-5 py-4"><div className="w-8 h-8 bg-neutral-100 rounded-full ml-auto" /></td>
    </tr>
  );
}

/**
 * Displays the user's orders with search, status filtering, automatic refresh, and detail and cancellation modals.
 */
export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatedIds, setUpdatedIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const prevStatusRef = useRef({});

  // SINGLE MODAL STATE — one modal for everything
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalMode, setModalMode] = useState("details"); // 'details' | 'cancel'
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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
      setModalMode("details");
      setCancelTargetId(null);
      // update local state optimistically
      setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, orderStatus: "Cancelled" } : o)));
      if (selectedOrder?._id === id) {
        setSelectedOrder((prev) => prev && { ...prev, orderStatus: "Cancelled" });
      }
      fetchOrders(true);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const openDetails = (order) => {
    setSelectedOrder(order);
    setModalMode("details");
  };

  const requestCancel = (id) => {
    setCancelTargetId(id);
    setModalMode("cancel");
  };

  const closeModal = () => {
    if (cancelling) return;
    setSelectedOrder(null);
    setCancelTargetId(null);
    setModalMode("details");
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const filtered = useMemo(() => {
    let r = [...orders];
    if (statusFilter !== "All") r = r.filter((o) => o.orderStatus === statusFilter);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      r = r.filter(
        (o) =>
          o._id.toLowerCase().includes(q) ||
          o.items?.some((it) => it.product?.name?.toLowerCase().includes(q))
      );
    }
    return r;
  }, [orders, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((o) => ["Pending", "Confirmed", "Processing"].includes(o.orderStatus)).length,
      shipped: orders.filter((o) => o.orderStatus === "Shipped").length,
      delivered: orders.filter((o) => o.orderStatus === "Delivered").length,
    };
  }, [orders]);

  const statuses = ["All", ...STATUS_STEPS, "Cancelled"];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Header */}
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight text-neutral-900 leading-none">My Orders</h1>
                <p className="text-sm text-neutral-500 mt-2">
                  Track, manage and revisit your orders — updates every 15s
                </p>
              </div>
              <button
                onClick={() => fetchOrders()}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-neutral-200 bg-white text-sm font-medium hover:bg-neutral-50 transition shrink-0"
              >
                <RotateCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-8">
              {[
                { label: "Total Orders", value: stats.total, icon: Package, bg: "bg-neutral-900 text-white", sub: "All time" },
                { label: "In Progress", value: stats.pending, icon: Clock3, bg: "bg-amber-100 text-amber-700 border border-amber-200", sub: "Pending → Processing" },
                { label: "Shipped", value: stats.shipped, icon: Truck, bg: "bg-violet-100 text-violet-700 border border-violet-200", sub: "On the way" },
                { label: "Delivered", value: stats.delivered, icon: CheckCircle2, bg: "bg-emerald-100 text-emerald-700 border border-emerald-200", sub: "Completed" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-neutral-200 bg-white p-4 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${s.bg}`}>
                    <s.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold leading-none text-neutral-900">{loading ? "—" : s.value}</div>
                    <div className="text-xs font-semibold text-neutral-700 mt-1">{s.label}</div>
                    <div className="text-[11px] text-neutral-500">{s.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by order ID or product name..."
                className="w-full h-11 pl-10 pr-4 bg-white border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 lg:pb-0">
              {statuses.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border transition shrink-0 ${
                    statusFilter === s
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-900 hover:text-neutral-900"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> {error}
              </span>
              <button onClick={() => fetchOrders()} className="font-semibold underline hover:no-underline">
                Retry
              </button>
            </div>
          )}

          {/* Table */}
          {!loading && filtered.length === 0 && !error ? (
            <div className="mt-8 bg-white rounded-[24px] border border-neutral-200 py-16 px-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-neutral-100 border border-neutral-200 grid place-items-center mx-auto mb-4">
                <Package className="w-7 h-7 text-neutral-400" />
              </div>
              <p className="text-base font-semibold text-neutral-900">
                {searchQuery || statusFilter !== "All" ? "No matching orders" : "No orders yet"}
              </p>
              <p className="text-sm text-neutral-500 mt-1 max-w-sm mx-auto">
                {searchQuery || statusFilter !== "All"
                  ? "Try adjusting your search or filter."
                  : "Items you order will show up here. Let’s get you something great."}
              </p>
              {searchQuery || statusFilter !== "All" ? (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("All");
                  }}
                  className="mt-6 px-6 py-2.5 bg-neutral-900 text-white rounded-full text-sm font-medium hover:bg-black transition"
                >
                  Clear filters
                </button>
              ) : (
                <a
                  href="/shop"
                  className="inline-flex items-center gap-1.5 mt-6 px-6 py-2.5 bg-neutral-900 text-white rounded-full text-sm font-semibold hover:bg-black transition"
                >
                  Start shopping <ChevronRight className="w-4 h-4" />
                </a>
              )}
            </div>
          ) : (
            <div className="mt-6 bg-white rounded-[24px] border border-neutral-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-neutral-50/80 border-b border-neutral-200">
                      <th className="pl-5 pr-3 py-3 text-left text-xs font-semibold tracking-widest uppercase text-neutral-500">
                        Order
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-semibold tracking-widest uppercase text-neutral-500 hidden sm:table-cell">
                        Items
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-semibold tracking-widest uppercase text-neutral-500 hidden md:table-cell">
                        Payment
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-semibold tracking-widest uppercase text-neutral-500">
                        Status
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-semibold tracking-widest uppercase text-neutral-500">
                        Total
                      </th>
                      <th className="pl-3 pr-5 py-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? Array.from({ length: 4 }).map((_, i) => <OrderRowSkeleton key={i} />)
                      : filtered.map((order) => (
                          <OrderRow
                            key={order._id}
                            order={order}
                            isUpdated={updatedIds.has(order._id)}
                            onView={openDetails}
                          />
                        ))}
                  </tbody>
                </table>
              </div>

              {!loading && filtered.length > 0 && (
                <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-500">
                  <span>
                    Showing <b className="text-neutral-900">{filtered.length}</b> of{" "}
                    <b className="text-neutral-900">{orders.length}</b> orders
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Auto-refresh every 15s • Click row for details
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── SINGLE MODAL INSTANCE ── */}
      <AppModal open={!!selectedOrder || !!cancelTargetId} onClose={closeModal}>
        {modalMode === "cancel" && cancelTargetId ? (
          <CancelConfirmContent
            orderId={cancelTargetId}
            cancelling={cancelling}
            onConfirm={cancelOrder}
            onClose={() => setModalMode("details")}
          />
        ) : selectedOrder ? (
          <OrderDetailsContent
            order={selectedOrder}
            onRequestCancel={requestCancel}
            onClose={closeModal}
          />
        ) : null}
      </AppModal>

      <style>{`
        @keyframes slideUp { from { transform: translateY(16px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        .scrollbar-hide::-webkit-scrollbar { display: none }
      `}</style>
    </>
  );
}
