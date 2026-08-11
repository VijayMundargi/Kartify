import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  ReceiptText,
  RotateCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";

import API from "../../../api/axios.js";
import Navbar from "../../../components/navbar/Navbar.jsx";

const MY_ORDERS_ENDPOINT = "/order/my-orders";
const POLL_INTERVAL = 15000;
const ORDERS_PER_PAGE = 10;
const PLACEHOLDER_IMAGE = "https://via.placeholder.com/100?text=No+Image";
const STATUS_STEPS = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
];

const statusStyles = {
  Pending: "border-slate-200 bg-slate-50 text-slate-700",
  Confirmed: "border-blue-200 bg-blue-50 text-blue-700",
  Processing: "border-amber-200 bg-amber-50 text-amber-700",
  Shipped: "border-violet-200 bg-violet-50 text-violet-700",
  Delivered: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Cancelled: "border-red-200 bg-red-50 text-red-700",
};

const statusDotStyles = {
  Pending: "bg-slate-500",
  Confirmed: "bg-blue-500",
  Processing: "bg-amber-500",
  Shipped: "bg-violet-500",
  Delivered: "bg-emerald-500",
  Cancelled: "bg-red-500",
};

const paymentMethodLabels = {
  COD: "Cash on delivery",
  UPI: "UPI",
  CARD: "Card",
};

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const formatDateTime = (date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || fallback;

const getOrderItemName = (item) =>
  item?.product?.name || item?.name || "Product unavailable";

const getOrderItemImage = (item) =>
  item?.product?.images?.[0]?.url || item?.images?.[0]?.url || PLACEHOLDER_IMAGE;

const getAddressLine = (address = {}) =>
  address.street || address.addressLine1 || "";

const getPostalCode = (address = {}) =>
  address.pincode || address.postalCode || "";

function Spinner({ dark = false, className = "h-4 w-4" }) {
  return (
    <Loader2
      className={`${className} animate-spin ${
        dark ? "text-slate-900" : "text-white"
      }`}
      aria-hidden="true"
    />
  );
}

function StatusBadge({ status, updated = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
        statusStyles[status] || statusStyles.Pending
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          statusDotStyles[status] || statusDotStyles.Pending
        } ${updated ? "animate-pulse" : ""}`}
      />
      {status || "Pending"}
    </span>
  );
}

function StatusTracker({ status }) {
  if (status === "Cancelled") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-red-600 shadow-sm ring-1 ring-red-200">
          <X className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-semibold text-red-900">Order cancelled</p>
          <p className="mt-1 text-[11px] leading-5 text-red-700">
            This order is no longer being processed.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = Math.max(0, STATUS_STEPS.indexOf(status));

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-[560px] items-start">
        {STATUS_STEPS.map((step, index) => {
          const complete = index < currentIndex;
          const active = index === currentIndex;
          const reached = complete || active;
          const isLast = index === STATUS_STEPS.length - 1;

          return (
            <React.Fragment key={step}>
              <div className="flex w-20 shrink-0 flex-col items-center text-center">
                <div
                  className={`grid h-8 w-8 place-items-center rounded-full border-2 transition ${
                    reached
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-300"
                  } ${active ? "ring-4 ring-slate-900/10" : ""}`}
                >
                  {complete ? (
                    <Check className="h-4 w-4" />
                  ) : active ? (
                    <span className="h-2 w-2 rounded-full bg-white" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  )}
                </div>
                <span
                  className={`mt-2 text-[10px] font-semibold ${
                    reached ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {step}
                </span>
              </div>

              {!isLast && (
                <div className="mt-[15px] h-0.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      complete ? "w-full bg-slate-900" : "w-0"
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function AppModal({ open, onClose, children, locked = false }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !locked) {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") return;
      const elements = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!elements?.length) return;

      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const frame = requestAnimationFrame(() => closeButtonRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, locked]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        onClick={locked ? undefined : onClose}
        className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
        aria-label="Close dialog"
      />

      <div
        ref={dialogRef}
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
        role="dialog"
        aria-modal="true"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          disabled={locked}
          className="absolute right-4 top-4 z-20 grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function OrderDetailsContent({ order, onRequestCancel, onClose }) {
  const items = order.items || [];
  const address = order.shippingAddress || {};
  const cancellable = order.orderStatus === "Pending";

  return (
    <>
      <header className="border-b border-slate-200 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 pr-10">
          <StatusBadge status={order.orderStatus} />
          <span className="text-[11px] text-slate-400">
            Order #{String(order._id).slice(-8).toUpperCase()}
          </span>
        </div>
        <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
          Order details
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDateTime(order.createdAt)}
          </span>
          <span>{items.length} {items.length === 1 ? "product" : "products"}</span>
          <span className="font-semibold text-slate-900">
            {formatPrice(order.totalAmount)}
          </span>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-slate-50/70 px-5 py-5 sm:px-6">
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          Fulfilment progress
        </p>
        <StatusTracker status={order.orderStatus} />
      </section>

      <section className="px-5 py-5 sm:px-6">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-900">Products</p>
          <span className="text-[11px] text-slate-400">{items.length} line items</span>
        </div>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
          {items.map((item) => {
            const key = item.product?._id || item._id;
            const quantity = Number(item.quantity || 0);
            const price = Number(item.price || 0);

            return (
              <div key={key} className="flex items-center gap-3 bg-white p-3 sm:p-4">
                <img
                  src={getOrderItemImage(item)}
                  alt={getOrderItemName(item)}
                  className="h-14 w-14 rounded-lg border border-slate-200 bg-slate-50 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {getOrderItemName(item)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Quantity {quantity} × {formatPrice(price)}
                  </p>
                </div>
                <p className="text-sm font-semibold text-slate-950">
                  {formatPrice(price * quantity)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-3 px-5 pb-5 sm:grid-cols-2 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <MapPin className="h-3.5 w-3.5" />
            Delivery address
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-950">
            {address.fullName || "Customer"}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            {address.phone}
            <br />
            {getAddressLine(address)}
            {address.addressLine2 ? `, ${address.addressLine2}` : ""}
            <br />
            {address.city}, {address.state} {getPostalCode(address)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <CreditCard className="h-3.5 w-3.5" />
            Payment summary
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-950">
            {paymentMethodLabels[order.paymentMethod] || order.paymentMethod}
          </p>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                order.paymentStatus === "Paid"
                  ? "bg-emerald-500"
                  : "bg-amber-500"
              }`}
            />
            <span className="text-[11px] text-slate-500">
              {order.paymentStatus || "Pending"}
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">Order total</span>
            <span className="text-lg font-semibold tracking-tight text-slate-950">
              {formatPrice(order.totalAmount)}
            </span>
          </div>
        </div>
      </section>

      <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Close
        </button>
        {cancellable && (
          <button
            type="button"
            onClick={() => onRequestCancel(order._id)}
            className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
          >
            Cancel order
          </button>
        )}
      </footer>
    </>
  );
}

function CancelConfirmContent({ orderId, cancelling, onConfirm, onClose }) {
  return (
    <div className="p-6">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-200">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">
        Cancel this order?
      </h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        The order will stop processing and this action cannot be undone. Any
        applicable refund will follow the original payment method and policy.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={cancelling}
          className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          Keep order
        </button>
        <button
          type="button"
          onClick={() => onConfirm(orderId)}
          disabled={cancelling}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
        >
          {cancelling && <Spinner />}
          {cancelling ? "Cancelling order" : "Confirm cancellation"}
        </button>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = "neutral" }) {
  const tones = {
    neutral: "bg-slate-950 text-white",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    violet: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200",
    emerald: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-xl font-semibold leading-none tracking-tight text-slate-950">
            {value}
          </p>
          <p className="mt-1.5 text-[11px] font-semibold text-slate-500">{label}</p>
        </div>
      </div>
    </div>
  );
}

function OrderRow({ order, isUpdated, onView }) {
  const itemCount = order.items?.length || 0;

  return (
    <tr
      onClick={() => onView(order)}
      className={`group cursor-pointer border-b border-slate-100 transition last:border-b-0 hover:bg-slate-50 ${
        isUpdated ? "bg-emerald-50/60" : "bg-white"
      }`}
    >
      <td className="px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="hidden h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 sm:block">
            <img
              src={getOrderItemImage(order.items?.[0])}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-950">
                #{String(order._id).slice(-8).toUpperCase()}
              </span>
              {isUpdated && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white">
                  Updated
                </span>
              )}
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Clock3 className="h-3 w-3" />
              {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
      </td>

      <td className="hidden px-3 py-4 sm:table-cell">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
          <ShoppingBag className="h-3 w-3" />
          {itemCount} {itemCount === 1 ? "product" : "products"}
        </span>
      </td>

      <td className="hidden px-3 py-4 md:table-cell">
        <p className="text-xs font-medium text-slate-700">
          {paymentMethodLabels[order.paymentMethod] || order.paymentMethod}
        </p>
        <p className="mt-0.5 text-[10px] text-slate-400">
          {order.paymentStatus || "Pending"}
        </p>
      </td>

      <td className="px-3 py-4">
        <StatusBadge status={order.orderStatus} updated={isUpdated} />
      </td>

      <td className="px-3 py-4 text-right">
        <span className="text-sm font-semibold text-slate-950">
          {formatPrice(order.totalAmount)}
        </span>
      </td>

      <td className="px-4 py-4 text-right sm:px-5">
        <span className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-slate-300 transition group-hover:bg-white group-hover:text-slate-700 group-hover:shadow-sm group-hover:ring-1 group-hover:ring-slate-200">
          <ChevronRight className="h-4 w-4" />
        </span>
      </td>
    </tr>
  );
}

function OrderRowSkeleton() {
  return (
    <tr className="border-b border-slate-100 last:border-b-0">
      <td className="px-5 py-4">
        <div className="flex gap-3">
          <div className="h-11 w-11 animate-pulse rounded-lg bg-slate-100" />
          <div>
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-2.5 w-16 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      </td>
      <td className="hidden px-3 py-4 sm:table-cell">
        <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-100" />
      </td>
      <td className="hidden px-3 py-4 md:table-cell">
        <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
      </td>
      <td className="px-3 py-4">
        <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
      </td>
      <td className="px-3 py-4">
        <div className="ml-auto h-3.5 w-16 animate-pulse rounded bg-slate-200" />
      </td>
      <td className="px-5 py-4" />
    </tr>
  );
}

export default function MyOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedIds, setUpdatedIds] = useState(() => new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalMode, setModalMode] = useState("details");
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const previousStatusRef = useRef({});
  const updateTimerRef = useRef(null);
  const requestInFlightRef = useRef(false);

  const fetchOrders = useCallback(
    async ({ background = false } = {}) => {
      if (requestInFlightRef.current) return;
      requestInFlightRef.current = true;

      if (background) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const { data } = await API.get(MY_ORDERS_ENDPOINT);
        const freshOrders = Array.isArray(data.orders)
          ? data.orders
          : Array.isArray(data)
            ? data
            : [];
        const changed = new Set();

        freshOrders.forEach((order) => {
          const previousStatus = previousStatusRef.current[order._id];
          if (previousStatus && previousStatus !== order.orderStatus) {
            changed.add(order._id);
          }
          previousStatusRef.current[order._id] = order.orderStatus;
        });

        setOrders(freshOrders);
        setSelectedOrder((current) => {
          if (!current) return null;
          return (
            freshOrders.find((order) => order._id === current._id) || current
          );
        });

        if (changed.size > 0) {
          setUpdatedIds(changed);
          window.clearTimeout(updateTimerRef.current);
          updateTimerRef.current = window.setTimeout(
            () => setUpdatedIds(new Set()),
            5000,
          );
        }
      } catch (requestError) {
        setError(getErrorMessage(requestError, "Unable to load your orders."));
        if (requestError?.response?.status === 401) {
          navigate("/login", { replace: true });
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        requestInFlightRef.current = false;
      }
    },
    [navigate],
  );

  useEffect(() => {
    fetchOrders();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchOrders({ background: true });
      }
    }, POLL_INTERVAL);

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        fetchOrders({ background: true });
      }
    };

    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(updateTimerRef.current);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [fetchOrders]);

  const cancelOrder = async (id) => {
    try {
      setCancelling(true);
      await API.put(`/order/cancel/${id}`);
      toast.success("Order cancelled successfully.");
      setOrders((current) =>
        current.map((order) =>
          order._id === id
            ? { ...order, orderStatus: "Cancelled" }
            : order,
        ),
      );
      setSelectedOrder((current) =>
        current?._id === id
          ? { ...current, orderStatus: "Cancelled" }
          : current,
      );
      setCancelTargetId(null);
      setModalMode("details");
      await fetchOrders({ background: true });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to cancel the order."));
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

  const closeModal = useCallback(() => {
    if (cancelling) return;
    setSelectedOrder(null);
    setCancelTargetId(null);
    setModalMode("details");
  }, [cancelling]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "All" || order.orderStatus === statusFilter;
      const matchesSearch =
        !query ||
        String(order._id).toLowerCase().includes(query) ||
        order.items?.some((item) =>
          getOrderItemName(item).toLowerCase().includes(query),
        );

      return matchesStatus && matchesSearch;
    });
  }, [orders, searchQuery, statusFilter]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      inProgress: orders.filter((order) =>
        ["Pending", "Confirmed", "Processing"].includes(order.orderStatus),
      ).length,
      shipped: orders.filter((order) => order.orderStatus === "Shipped").length,
      delivered: orders.filter((order) => order.orderStatus === "Delivered")
        .length,
    }),
    [orders],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / ORDERS_PER_PAGE),
  );
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const statuses = ["All", ...STATUS_STEPS, "Cancelled"];

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-slate-50 pt-16">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <ReceiptText className="h-3.5 w-3.5" />
                  Purchase history
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  My orders
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Track fulfilment, review purchases, and manage active orders.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 sm:flex">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live status updates
                </div>
                <button
                  type="button"
                  onClick={() => fetchOrders({ background: true })}
                  disabled={refreshing || loading}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCw
                    className={`h-3.5 w-3.5 ${
                      refreshing || loading ? "animate-spin" : ""
                    }`}
                  />
                  {refreshing ? "Refreshing" : "Refresh"}
                </button>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                icon={Package}
                label="Total orders"
                value={loading ? "—" : stats.total}
              />
              <StatCard
                icon={Clock3}
                label="In progress"
                value={loading ? "—" : stats.inProgress}
                tone="amber"
              />
              <StatCard
                icon={Truck}
                label="Shipped"
                value={loading ? "—" : stats.shipped}
                tone="violet"
              />
              <StatCard
                icon={CheckCircle2}
                label="Delivered"
                value={loading ? "—" : stats.delivered}
                tone="emerald"
              />
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search order number or product..."
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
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

              <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                {statuses.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`h-9 shrink-0 rounded-lg border px-3 text-xs font-semibold transition ${
                      statusFilter === status
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-2 text-xs font-medium text-red-700">
                <AlertTriangle className="h-4 w-4" />
                {error}
              </span>
              <button
                type="button"
                onClick={() => fetchOrders()}
                className="text-left text-xs font-semibold text-red-800 underline sm:text-right"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && filteredOrders.length === 0 && !error ? (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white py-14 text-center shadow-sm">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-inset ring-slate-200">
                <Package className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-semibold text-slate-950">
                {searchQuery || statusFilter !== "All"
                  ? "No matching orders"
                  : "No orders yet"}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                {searchQuery || statusFilter !== "All"
                  ? "Try changing the search term or status filter."
                  : "Products you purchase through Kartify will appear here."}
              </p>
              {!searchQuery && statusFilter === "All" && (
                <Link
                  to="/shop"
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Browse products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        Order
                      </th>
                      <th className="hidden px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:table-cell">
                        Products
                      </th>
                      <th className="hidden px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 md:table-cell">
                        Payment
                      </th>
                      <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        Status
                      </th>
                      <th className="px-3 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        Total
                      </th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? Array.from({ length: 5 }).map((_, index) => (
                          <OrderRowSkeleton key={index} />
                        ))
                      : paginatedOrders.map((order) => (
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

              {!loading && filteredOrders.length > 0 && (
                <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      Showing {(currentPage - 1) * ORDERS_PER_PAGE + 1}–
                      {Math.min(
                        currentPage * ORDERS_PER_PAGE,
                        filteredOrders.length,
                      )} of {filteredOrders.length}
                    </span>
                    <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
                    <span className="hidden sm:block">Auto-refreshes every 15 seconds</span>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        disabled={currentPage === 1}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        aria-label="Previous page"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="px-2 text-[11px] font-semibold text-slate-600">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) => Math.min(totalPages, page + 1))
                        }
                        disabled={currentPage === totalPages}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        aria-label="Next page"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-900">Secure purchase history</p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Order details are available only to your authenticated account.
                </p>
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              Select any order to view full details
            </p>
          </div>
        </div>
      </main>

      <AppModal
        open={Boolean(selectedOrder || cancelTargetId)}
        onClose={closeModal}
        locked={cancelling}
      >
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
    </>
  );
}
