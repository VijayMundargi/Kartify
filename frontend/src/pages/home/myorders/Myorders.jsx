import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  MapPin,
  CreditCard,
  Package,
  ChevronRight,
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
  Pending: "bg-gray-50 text-gray-700 border border-gray-200",
  Confirmed: "bg-blue-50 text-blue-700 border border-blue-200",
  Processing: "bg-amber-50 text-amber-700 border border-amber-200",
  Shipped: "bg-violet-50 text-violet-700 border border-violet-200",
  Delivered: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Cancelled: "bg-red-50 text-red-700 border border-red-200",
};

const paymentMethodLabels = {
  COD: "Cash on Delivery",
  UPI: "UPI",
  CARD: "Card",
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
      <div className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
        <span className="h-2 w-2 rounded-full bg-red-500" />
        Order cancelled
      </div>
    );
  }
  const currentIndex = STATUS_STEPS.indexOf(status);
  return (
    <div className="flex w-full items-center">
      {STATUS_STEPS.map((step, i) => {
        const done = i <= currentIndex;
        const isLast = i === STATUS_STEPS.length - 1;
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-1.5">
              <div className={`grid h-7 w-7 place-items-center rounded-md border text-[11px] font-medium ${done ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-400"}`}>
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-1 w-1 rounded-full bg-gray-300" />}
              </div>
              <span className={`whitespace-nowrap text-[10px] ${done ? "font-medium text-gray-900" : "text-gray-500"}`}>{step}</span>
            </div>
            {!isLast && <div className={`mx-1 h-px flex-1 sm:mx-2 ${i < currentIndex ? "bg-gray-900" : "bg-gray-200"}`} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function AppModal({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/50" />
      <div className="relative flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
        <button onClick={onClose} className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50">
          <X className="h-4 w-4" />
        </button>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function OrderDetailsContent({ order, onRequestCancel, onClose }) {
  const items = order.items ?? [];
  return (
    <>
      <div className="border-b border-gray-200 px-6 py-5">
        <div className="flex items-center gap-2">
          <span className={`rounded-md px-2 py-1 text-[11px] font-medium ${statusStyles[order.orderStatus] || "bg-gray-50 text-gray-600 border border-gray-200"}`}>{order.orderStatus}</span>
          <span className="text-[11px] text-gray-500">#{order._id.slice(-8).toUpperCase()} • {formatDate(order.createdAt)}</span>
        </div>
        <h2 className="mt-3 text-[16px] font-semibold text-gray-900">Order Details</h2>
        <p className="mt-1 text-[12px] text-gray-500">{items.length} items • {formatPrice(order.totalAmount)}</p>
      </div>

      <div className="border-b border-gray-200 bg-gray-50 px-6 py-5">
        <StatusTracker status={order.orderStatus} />
      </div>

      <div className="px-6 py-5">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-gray-500">Items</p>
        <div className="divide-y divide-gray-100 overflow-hidden rounded-md border border-gray-200">
          {items.map((item) => (
            <div key={item.product?._id ?? item._id} className="flex items-center gap-3 bg-white p-3">
              <img src={item.product?.images?.[0]?.url || "https://via.placeholder.com/100"} alt={item.product?.name || "Product"} className="h-12 w-12 rounded-md border border-gray-200 bg-gray-50 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-gray-900">{item.product?.name || "Product unavailable"}</p>
                <p className="text-[11px] text-gray-500">Qty {item.quantity} • {formatPrice(item.price)}</p>
              </div>
              <p className="text-[13px] font-medium text-gray-900">{formatPrice(item.price * item.quantity)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 px-6 pb-5 sm:grid-cols-2">
        <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-500"><MapPin className="h-3 w-3" />Shipping</p>
          <p className="mt-2 text-[12px] font-medium text-gray-900">{order.shippingAddress?.fullName}</p>
          <p className="text-[12px] leading-4 text-gray-600">{order.shippingAddress?.phone}<br />{order.shippingAddress?.street} {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}<br />{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}</p>
        </div>
        <div className="rounded-md border border-gray-200 bg-white p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-500"><CreditCard className="h-3 w-3" />Payment</p>
          <p className="mt-2 text-[12px] font-medium text-gray-900">{paymentMethodLabels[order.paymentMethod] || order.paymentMethod}</p>
          <p className="mt-1 text-[11px] text-gray-500">{order.paymentStatus}</p>
          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3"><span className="text-[12px] text-gray-500">Total</span><span className="text-[14px] font-semibold text-gray-900">{formatPrice(order.totalAmount)}</span></div>
        </div>
      </div>

      <div className="flex gap-2 border-t border-gray-200 bg-gray-50 px-6 py-4">
        <button onClick={onClose} className="h-9 flex-1 rounded-md border border-gray-200 bg-white text-sm font-medium hover:bg-gray-50">Close</button>
        {order.orderStatus === "Pending" && <button onClick={() => onRequestCancel(order._id)} className="h-9 flex-1 rounded-md bg-red-600 text-sm font-medium text-white hover:bg-red-700">Cancel Order</button>}
      </div>
    </>
  );
}

function CancelConfirmContent({ orderId, cancelling, onConfirm, onClose }) {
  return (
    <div className="p-6">
      <div className="flex gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-md border border-red-200 bg-red-50"><AlertTriangle className="h-4 w-4 text-red-600" /></div>
        <div className="flex-1">
          <h3 className="text-[14px] font-semibold text-gray-900">Cancel order?</h3>
          <p className="mt-1 text-[12px] leading-5 text-gray-500">This action cannot be undone. The order will be marked as cancelled.</p>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button onClick={onClose} disabled={cancelling} className="h-9 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium hover:bg-gray-50 disabled:opacity-50">Keep order</button>
        <button onClick={() => onConfirm(orderId)} disabled={cancelling} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">{cancelling ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Cancelling</> : "Cancel order"}</button>
      </div>
    </div>
  );
}

function formatPrice(v) { return `₹${Number(v || 0).toLocaleString("en-IN")}`; }

function OrderRow({ order, isUpdated, onView }) {
  const itemCount = order.items?.length ?? 0;
  return (
    <tr onClick={() => onView(order)} className={`cursor-pointer border-b border-gray-100 bg-white hover:bg-gray-50 ${isUpdated ? "bg-emerald-50/50" : ""}`}>
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="hidden h-10 w-10 overflow-hidden rounded-md border border-gray-200 bg-gray-50 sm:block"><img src={order.items?.[0]?.product?.images?.[0]?.url || "https://via.placeholder.com/100"} alt="" className="h-full w-full object-cover" /></div>
          <div>
            <div className="flex items-center gap-2"><span className="text-[13px] font-medium text-gray-900">#{order._id.slice(-6).toUpperCase()}</span>{isUpdated && <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-medium text-white">Updated</span>}</div>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500"><Clock3 className="h-3 w-3" />{formatDate(order.createdAt)}</p>
          </div>
        </div>
      </td>
      <td className="hidden px-3 py-4 sm:table-cell"><span className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-medium text-gray-600"><ShoppingBag className="h-3 w-3" />{itemCount} items</span></td>
      <td className="hidden px-3 py-4 md:table-cell"><span className="text-[12px] text-gray-600">{paymentMethodLabels[order.paymentMethod] || order.paymentMethod}</span></td>
      <td className="px-3 py-4"><span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${statusStyles[order.orderStatus] || "bg-gray-50 text-gray-600 border border-gray-200"}`}><span className={`h-1.5 w-1.5 rounded-full ${order.orderStatus === "Cancelled" ? "bg-red-500" : order.orderStatus === "Delivered" ? "bg-emerald-500" : "bg-gray-900"}`} />{order.orderStatus}</span></td>
      <td className="px-3 py-4 text-right"><span className="text-[13px] font-semibold text-gray-900">{formatPrice(order.totalAmount)}</span></td>
      <td className="px-5 py-4 text-right"><ChevronRight className="ml-auto h-4 w-4 text-gray-400" /></td>
    </tr>
  );
}

function OrderRowSkeleton() {
  return (
    <tr className="border-b border-gray-100"><td className="px-5 py-4"><div className="flex gap-3"><div className="h-10 w-10 animate-pulse rounded-md bg-gray-100" /><div><div className="h-3 w-16 animate-pulse rounded bg-gray-200" /><div className="mt-1.5 h-2.5 w-12 animate-pulse rounded bg-gray-100" /></div></div></td><td className="hidden px-3 py-4 sm:table-cell"><div className="h-5 w-16 animate-pulse rounded-md bg-gray-100" /></td><td className="hidden px-3 py-4 md:table-cell"><div className="h-3 w-12 animate-pulse rounded bg-gray-100" /></td><td className="px-3 py-4"><div className="h-5 w-20 animate-pulse rounded-md bg-gray-100" /></td><td className="px-3 py-4"><div className="ml-auto h-3 w-12 animate-pulse rounded bg-gray-200" /></td></tr>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatedIds, setUpdatedIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const prevStatusRef = useRef({});
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalMode, setModalMode] = useState("details");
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
      if (changed.size > 0) { setUpdatedIds(changed); setTimeout(() => setUpdatedIds(new Set()), 4000); }
    } catch { setError("Unable to load orders"); }
    finally { setLoading(false); }
  };

  const cancelOrder = async (id) => {
    try {
      setCancelling(true);
      await API.put(`/order/cancel/${id}`);
      toast.success("Order cancelled");
      setModalMode("details");
      setCancelTargetId(null);
      setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, orderStatus: "Cancelled" } : o)));
      if (selectedOrder?._id === id) { setSelectedOrder((prev) => prev && { ...prev, orderStatus: "Cancelled" }); }
      fetchOrders(true);
    } catch (err) { toast.error(err.response?.data?.message || "Unable to cancel"); }
    finally { setCancelling(false); }
  };

  const openDetails = (order) => { setSelectedOrder(order); setModalMode("details"); };
  const requestCancel = (id) => { setCancelTargetId(id); setModalMode("cancel"); };
  const closeModal = () => { if (cancelling) return; setSelectedOrder(null); setCancelTargetId(null); setModalMode("details"); };

  useEffect(() => { fetchOrders(); const interval = setInterval(() => fetchOrders(true), POLL_INTERVAL); return () => clearInterval(interval); }, []);

  const filtered = useMemo(() => {
    let r = [...orders];
    if (statusFilter !== "All") r = r.filter((o) => o.orderStatus === statusFilter);
    if (searchQuery) { const q = searchQuery.toLowerCase(); r = r.filter((o) => o._id.toLowerCase().includes(q) || o.items?.some((it) => it.product?.name?.toLowerCase().includes(q))); }
    return r;
  }, [orders, searchQuery, statusFilter]);

  const stats = useMemo(() => ({ total: orders.length, pending: orders.filter((o) => ["Pending", "Confirmed", "Processing"].includes(o.orderStatus)).length, shipped: orders.filter((o) => o.orderStatus === "Shipped").length, delivered: orders.filter((o) => o.orderStatus === "Delivered").length }), [orders]);
  const statuses = ["All", ...STATUS_STEPS, "Cancelled"];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-6">
            <div className="flex items-center justify-between">
              <div><h1 className="text-[20px] font-semibold tracking-tight text-gray-900">My Orders</h1><p className="mt-1 text-[12px] text-gray-500">Track and manage all purchase orders</p></div>
              <button onClick={() => fetchOrders()} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 text-[12px] font-medium hover:bg-gray-50"><RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />Refresh</button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-lg border border-gray-200 bg-white p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-md bg-gray-900 text-white"><Package className="h-4 w-4" /></div><div><p className="text-[18px] font-semibold leading-none text-gray-900">{loading ? "—" : stats.total}</p><p className="mt-1 text-[11px] font-medium text-gray-500">Total Orders</p></div></div></div>
              <div className="rounded-lg border border-gray-200 bg-white p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-md border border-amber-200 bg-amber-50 text-amber-700"><Clock3 className="h-4 w-4" /></div><div><p className="text-[18px] font-semibold leading-none text-gray-900">{loading ? "—" : stats.pending}</p><p className="mt-1 text-[11px] font-medium text-gray-500">In Progress</p></div></div></div>
              <div className="rounded-lg border border-gray-200 bg-white p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-md border border-gray-200 bg-gray-50 text-gray-700"><Truck className="h-4 w-4" /></div><div><p className="text-[18px] font-semibold leading-none text-gray-900">{loading ? "—" : stats.shipped}</p><p className="mt-1 text-[11px] font-medium text-gray-500">Shipped</p></div></div></div>
              <div className="rounded-lg border border-gray-200 bg-white p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-4 w-4" /></div><div><p className="text-[18px] font-semibold leading-none text-gray-900">{loading ? "—" : stats.delivered}</p><p className="mt-1 text-[11px] font-medium text-gray-500">Delivered</p></div></div></div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-6 py-6">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search order ID or product..." className="h-10 w-full rounded-md border border-gray-300 bg-white pl-9 pr-3 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" /></div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {statuses.map((s) => (<button key={s} onClick={() => setStatusFilter(s)} className={`h-8 shrink-0 rounded-md border px-3 text-[12px] font-medium ${statusFilter === s ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"}`}>{s}</button>))}
            </div>
          </div>

          {error && <div className="mt-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700"><span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" />{error}</span><button onClick={() => fetchOrders()} className="font-medium underline">Retry</button></div>}

          {!loading && filtered.length === 0 && !error ? (
            <div className="mt-6 rounded-lg border border-gray-200 bg-white py-14 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-md border border-gray-200 bg-gray-50"><Package className="h-5 w-5 text-gray-400" /></div><p className="mt-3 text-[14px] font-medium text-gray-900">{searchQuery || statusFilter !== "All" ? "No matching orders" : "No orders yet"}</p><p className="mt-1 text-[12px] text-gray-500">Orders you place will appear here</p></div>
          ) : (
            <div className="mt-6 overflow-hidden rounded-lg border border-gray-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-gray-200 bg-gray-50"><th className="px-5 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500">Order</th><th className="hidden px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500 sm:table-cell">Items</th><th className="hidden px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500 md:table-cell">Payment</th><th className="px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500">Status</th><th className="px-3 py-2.5 text-right text-[11px] font-medium uppercase tracking-wide text-gray-500">Total</th><th className="px-5 py-2.5"></th></tr></thead>
                  <tbody>{loading ? Array.from({ length: 4 }).map((_, i) => <OrderRowSkeleton key={i} />) : filtered.map((order) => <OrderRow key={order._id} order={order} isUpdated={updatedIds.has(order._id)} onView={openDetails} />)}</tbody>
                </table>
              </div>
              {!loading && filtered.length > 0 && <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-5 py-3 text-[11px] text-gray-500"><span>{filtered.length} of {orders.length} orders</span><span className="hidden sm:block">Auto-refresh 15s • Click row for details</span></div>}
            </div>
          )}
        </div>
      </div>

      <AppModal open={!!selectedOrder || !!cancelTargetId} onClose={closeModal}>
        {modalMode === "cancel" && cancelTargetId ? <CancelConfirmContent orderId={cancelTargetId} cancelling={cancelling} onConfirm={cancelOrder} onClose={() => setModalMode("details")} /> : selectedOrder ? <OrderDetailsContent order={selectedOrder} onRequestCancel={requestCancel} onClose={closeModal} /> : null}
      </AppModal>
    </>
  );
}
