import React, { useEffect, useState } from "react";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";

// NOTE: adjust to your real endpoints.
const ORDERS_ENDPOINT = "/order/admin/orders";
const STATUS_UPDATE_ENDPOINT = (id) =>
  `/order/admin/orders/${id}`;

const STATUS_OPTIONS = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-cyan-50 text-cyan-700 border-cyan-200",
  Processing: "bg-blue-50 text-blue-700 border-blue-200",
  Shipped: "bg-violet-50 text-violet-700 border-violet-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-red-50 text-red-700 border-red-200",
};

function Order() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await API.get(ORDERS_ENDPOINT);
      setOrders(data.orders || data || []);
    } catch (err) {
      console.error(err);
      setError("Couldn't load orders.");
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
    // Optimistic update
    setOrders((cur) =>
      cur.map((o) => (o._id === orderId ? { ...o, orderStatus: newStatus } : o))
    );
    try {
      await API.put(
  STATUS_UPDATE_ENDPOINT(orderId),
  {
    orderStatus: newStatus,
  }
);
    } catch (err) {
      console.error(err);
      setOrders(prev); // revert on failure
    } finally {
      setUpdatingId(null);
    }
  };

const filtered = orders.filter((o) => {
  const matchesSearch =
    !search ||
    o._id.toLowerCase().includes(search.toLowerCase()) ||
    o.customerName?.toLowerCase().includes(search.toLowerCase());
  const matchesStatus =
    statusFilter === "all" ||
    o.orderStatus === statusFilter;   // fixed: was `order.orderStatus`
  return matchesSearch && matchesStatus;
});
  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
                Orders
              </h1>
              <p className="text-sm text-neutral-500 mt-1">
                {loading ? "Loading…" : `${filtered.length} orders`}
              </p>
            </div>

            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Search by order or customer…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-56 px-3.5 py-2 text-sm rounded-lg border border-neutral-200 bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-300 transition-colors"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 transition-colors capitalize"
              >
                <option value="all">All statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
              {error}
              <button onClick={fetchOrders} className="font-medium underline">
                Retry
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            {loading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 bg-neutral-100 rounded animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-20 text-center text-neutral-400 text-sm">
                No orders match your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-neutral-500 border-b border-neutral-100">
                      <th className="px-5 py-3 font-medium">Order ID</th>
                      <th className="px-5 py-3 font-medium">Customer</th>
                      <th className="px-5 py-3 font-medium">Items</th>
                      <th className="px-5 py-3 font-medium">Amount</th>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((order) => (
                      <tr key={order._id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60">
                        <td className="px-5 py-3 font-medium text-neutral-900">
                          #{order._id.slice(-6).toUpperCase()}
                        </td>
                        <td className="px-5 py-3 text-neutral-600">{order.user?.name}</td>
                        <td className="px-5 py-3 text-neutral-500">
                          {order.items?.length ?? 0} item{order.items?.length === 1 ? "" : "s"}
                        </td>
                        <td className="px-5 py-3 text-neutral-900">₹{order.totalAmount}</td>
                        <td className="px-5 py-3 text-neutral-500">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3">
                          <select
                            value={order.orderStatus}
                            disabled={updatingId === order._id}
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                            className={`text-xs font-medium px-2.5 py-1.5 rounded-full border capitalize focus:outline-none disabled:opacity-50 ${
                              statusStyles[order.orderStatus] || "bg-neutral-100 text-neutral-600 border-neutral-200"
                            }`}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Order;