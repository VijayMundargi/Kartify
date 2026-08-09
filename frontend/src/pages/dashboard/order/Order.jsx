import React, { useEffect, useState, useMemo } from "react";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import {
  Search,
  Package,
  Clock,
  RefreshCw,
  X,
  User,
  Calendar,
  IndianRupee,
  ShoppingBag,
  ChevronDown,
  AlertTriangle,
} from "lucide-react";

// TODO: Add your backend endpoints later
// Example: const ORDERS_ENDPOINT = "/api/orders";
// Example: const STATUS_UPDATE_ENDPOINT = (id) => `/api/orders/${id}`;
// Currently removed — set your own endpoints when backend is ready
const ORDERS_ENDPOINT = ""; // <-- add your endpoint here
const STATUS_UPDATE_ENDPOINT = (id) => ""; // <-- add your endpoint here

const STATUS_OPTIONS = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-cyan-50 text-cyan-700 border-cyan-200",
  Processing: "bg-blue-50 text-blue-700 border-blue-200",
  Shipped: "bg-violet-50 text-violet-700 border-violet-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-red-50 text-red-700 border-red-200",
};

/**
 * Displays detailed information for a selected order in a modal.
 * @param {Object} order - The order to display.
 * @param {boolean} open - Whether the modal is visible.
 * @param {Function} onClose - Callback invoked when the modal is closed.
 */
function OrderDetailsModal({ order, open, onClose }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => (document.body.style.overflow = "unset");
  }, [open]);

  if (!open || !order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div onClick={onClose} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px]" />
      <div className="relative w-full sm:max-w-[640px] bg-white sm:rounded-[24px] rounded-t-[24px] max-h-[90vh] flex flex-col shadow-2xl animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)] overflow-hidden">
        <div className="px-6 sm:px-7 py-5 border-b border-neutral-100 flex items-center justify-between shrink-0">
          <div>
            <p className="text-xs font-bold tracking-widest uppercase text-neutral-500">Order</p>
            <h3 className="text-lg font-bold text-neutral-900">#{order._id.slice(-8).toUpperCase()}</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full border capitalize ${statusStyles[order.orderStatus] || "bg-neutral-100 text-neutral-600"}`}>
              {order.orderStatus}
            </span>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200 ml-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6 sm:p-7 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1"><User className="w-3.5 h-3.5" /> Customer</div>
              <p className="font-semibold text-neutral-900 mt-1 text-sm">{order.user?.name || order.customerName || "Guest"}</p>
              <p className="text-xs text-neutral-500">{order.user?.email || order.customerEmail || ""}</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Date</div>
              <p className="font-semibold text-neutral-900 mt-1 text-sm">{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
              <p className="text-xs text-neutral-500">{new Date(order.createdAt).toLocaleTimeString("en-IN")}</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-neutral-900 mb-2 flex items-center gap-2"><ShoppingBag className="w-4 h-4" /> Items ({order.items?.length || 0})</h4>
            <div className="rounded-2xl border border-neutral-200 overflow-hidden divide-y">
              {(order.items || []).map((item, i) => (
                <div key={i} className="flex gap-3 p-3 items-center">
                  <img src={item.product?.images?.[0]?.url || "https://via.placeholder.com/80"} alt={item.product?.name || "Item"} className="w-12 h-12 rounded-xl object-cover border bg-neutral-50" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">{item.product?.name || item.name || "Product"}</p>
                    <p className="text-xs text-neutral-500">Qty {item.quantity || item.qty} × ₹{Number(item.price || 0).toLocaleString("en-IN")}</p>
                  </div>
                  <span className="text-sm font-bold">₹{Number((item.price || 0) * (item.quantity || 1)).toLocaleString("en-IN")}</span>
                </div>
              ))}
              {(!order.items || order.items.length === 0) && <p className="text-sm text-neutral-500 p-4 text-center">No items</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 p-4 flex items-center justify-between bg-neutral-50">
            <span className="text-sm font-medium text-neutral-600 flex items-center gap-2"><IndianRupee className="w-4 h-4" /> Total Amount</span>
            <span className="text-xl font-bold text-neutral-900">₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</span>
          </div>

          {order.shippingAddress && (
            <div className="rounded-2xl border border-neutral-200 p-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500 mb-1">Shipping Address</p>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {order.shippingAddress.fullName || order.shippingAddress.name}<br />
                {order.shippingAddress.street || order.shippingAddress.addressLine1}, {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode || order.shippingAddress.postalCode}<br />
                <span className="text-neutral-500">{order.shippingAddress.phone}</span>
              </p>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-6 border-t border-neutral-100 flex gap-3 shrink-0">
          <button onClick={onClose} className="flex-1 h-11 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50">Close</button>
        </div>
      </div>
    </div>
  );
}

/**
 * Renders the order management page with filtering, status updates, and order details.
 * @returns {JSX.Element} The order management interface.
 */
export default function Order() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await API.get(ORDERS_ENDPOINT);
      setOrders(data.orders || data.data || data || []);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Couldn't load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    const prev = orders;
    setUpdatingId(orderId);
    setOrders((cur) => cur.map((o) => (o._id === orderId ? { ...o, orderStatus: newStatus } : o)));
    try {
      await API.put(STATUS_UPDATE_ENDPOINT(orderId), { orderStatus: newStatus });
      toast.success(`Status → ${newStatus}`);
      if (selectedOrder?._id === orderId) setSelectedOrder((s) => ({ ...s, orderStatus: newStatus }));
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update status");
      setOrders(prev);
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        !search ||
        o._id.toLowerCase().includes(search.toLowerCase()) ||
        o.customerName?.toLowerCase().includes(search.toLowerCase()) ||
        o.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
        o.user?.email?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || o.orderStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const counts = useMemo(() => {
    const c = { all: orders.length };
    STATUS_OPTIONS.forEach((s) => (c[s] = orders.filter((o) => o.orderStatus === s).length));
    return c;
  }, [orders]);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Header */}
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-7">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-[32px] font-bold tracking-tight text-neutral-900 leading-none flex items-center gap-3">
                    Orders
                    {!loading && <span className="px-3 py-1 rounded-full bg-neutral-900 text-white text-sm font-bold">{filtered.length}</span>}
                  </h1>
                  <p className="text-sm text-neutral-500 mt-1.5">Manage and update all customer orders</p>
                </div>
                <button
                  onClick={fetchOrders}
                  disabled={loading}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white border border-neutral-200 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50 shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                </button>
              </div>

              {/* Filters */}
              <div className="flex flex-col lg:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Search by order ID, customer or email…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
                  />
                  {search && (
                    <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white border grid place-items-center hover:bg-neutral-50">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 lg:pb-0">
                  <button
                    onClick={() => setStatusFilter("all")}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border transition shrink-0 ${statusFilter === "all" ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-900"}`}
                  >
                    All <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${statusFilter === "all" ? "bg-white/20" : "bg-neutral-100"}`}>{counts.all}</span>
                  </button>
                  {STATUS_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border capitalize transition shrink-0 ${statusFilter === s ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-900"}`}
                    >
                      {s} <span className={`ml-1 text-xs ${statusFilter === s ? "text-white/70" : "text-neutral-400"}`}>{counts[s] || 0}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-8">
          {error && (
            <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
              <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span>
              <button onClick={fetchOrders} className="font-semibold underline hover:no-underline">Retry</button>
            </div>
          )}

          <div className="bg-white rounded-[24px] border border-neutral-200 overflow-hidden shadow-sm">
            {loading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-14 h-14 rounded-2xl bg-neutral-50 border border-neutral-200 grid place-items-center mx-auto mb-3">
                  <Package className="w-6 h-6 text-neutral-400" />
                </div>
                <p className="font-semibold text-neutral-900">No orders found</p>
                <p className="text-sm text-neutral-500 mt-1">Try adjusting your search or filter.</p>
                {(search || statusFilter !== "all") && (
                  <button
                    onClick={() => { setSearch(""); setStatusFilter("all"); }}
                    className="mt-4 px-5 py-2 rounded-full bg-neutral-900 text-white text-sm font-medium hover:bg-black"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold tracking-widest uppercase text-neutral-500 border-b border-neutral-100 bg-neutral-50/60">
                      <th className="px-5 sm:px-6 py-3">Order ID</th>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Items</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 sm:px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((order) => (
                      <tr
                        key={order._id}
                        onClick={() => setSelectedOrder(order)}
                        className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60 cursor-pointer transition group"
                      >
                        <td className="px-5 sm:px-6 py-3.5">
                          <span className="font-semibold text-neutral-900 group-hover:text-black">#{order._id.slice(-6).toUpperCase()}</span>
                          <span className="hidden sm:inline ml-2 text-xs text-neutral-400">• view</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-neutral-900">{order.user?.name || order.customerName || "—"}</div>
                          <div className="text-xs text-neutral-500">{order.user?.email || ""}</div>
                        </td>
                        <td className="px-5 py-3.5 text-neutral-600">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-medium">
                            <ShoppingBag className="w-3 h-3" /> {order.items?.length ?? 0}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-bold text-neutral-900">₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</td>
                        <td className="px-5 py-3.5 text-neutral-500 whitespace-nowrap text-xs">
                          <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                        </td>
                        <td className="px-5 sm:px-6 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <div className="relative inline-flex items-center">
                            <select
                              value={order.orderStatus}
                              disabled={updatingId === order._id}
                              onChange={(e) => handleStatusChange(order._id, e.target.value)}
                              className={`appearance-none pr-7 pl-3 py-1.5 rounded-full border text-xs font-semibold capitalize focus:outline-none focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-50 cursor-pointer ${statusStyles[order.orderStatus] || "bg-neutral-100 text-neutral-600 border-neutral-200"}`}
                            >
                              {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 absolute right-2 pointer-events-none text-current opacity-60" />
                            {updatingId === order._id && <span className="ml-2 w-4 h-4 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin inline-block" />}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && filtered.length > 0 && (
            <p className="text-center text-xs text-neutral-400 mt-4">Showing {filtered.length} of {orders.length} orders • Click row for details • Status updates are optimistic</p>
          )}
        </div>
      </div>

      {/* Single modal */}
      <OrderDetailsModal order={selectedOrder} open={!!selectedOrder} onClose={() => setSelectedOrder(null)} />

      <style>{`
        @keyframes slideUp { from { transform: translateY(12px); opacity:0 } to { transform: translateY(0); opacity:1 } }
        .scrollbar-hide::-webkit-scrollbar { display: none }
      `}</style>
    </>
  );
}
