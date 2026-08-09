import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/navbar/Navbar";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  TrendingUp,
  ArrowUpRight,
  RefreshCw,
  X,
  Calendar,
  CreditCard,
  User,
  Inbox,
  BarChart3,
  PieChart as PieIcon,
} from "lucide-react";

/**
 * Render a dashboard metric card with optional loading and trend states.
 * @param {Object} props - The card configuration.
 * @param {string} props.label - The metric label.
 * @param {*} props.value - The metric value.
 * @param {string} [props.sub] - Optional supporting trend text.
 * @param {React.ComponentType} props.icon - The metric icon component.
 * @param {boolean} [props.loading] - Whether to display a loading placeholder.
 * @param {string} props.accent - CSS classes for the icon accent styling.
 * @returns {JSX.Element} The rendered metric card.
 */
function StatCard({ label, value, sub, icon: Icon, loading, accent }) {
  return (
    <div className="bg-white rounded-[24px] border border-neutral-200 p-5 hover:border-neutral-300 hover:shadow-sm transition">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl grid place-items-center ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="w-7 h-7 rounded-full bg-neutral-50 border border-neutral-200 grid place-items-center text-neutral-400">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="mt-4">
        <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">{label}</p>
        {loading ? (
          <div className="h-7 w-24 bg-neutral-100 rounded-full animate-pulse mt-2" />
        ) : (
          <p className="text-[28px] font-bold tracking-tight text-neutral-900 leading-none mt-2">{value}</p>
        )}
        {!loading && sub && <p className="text-xs text-neutral-500 mt-1.5 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {sub}</p>}
      </div>
    </div>
  );
}

const statusStyles = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  processing: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200",
  shipped: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
  confirmed: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",
};

/**
 * Render a revenue trend chart or an appropriate loading or empty state.
 * @param {number[]} data - Revenue values ordered by day.
 * @param {boolean} loading - Whether to display the loading placeholder.
 * @returns {JSX.Element} The rendered chart or state placeholder.
 */
function RevenueSparkline({ data, loading }) {
  if (loading) return <div className="h-[140px] bg-neutral-100 rounded-xl animate-pulse" />;
  if (!data || data.length === 0) return <div className="h-[140px] grid place-items-center text-sm text-neutral-400 border border-dashed rounded-xl">No revenue data yet</div>;

  const W = 400, H = 120, P = 12;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = P + (i * (W - P * 2)) / (data.length - 1 || 1);
    const y = H - P - ((v - min) / range) * (H - P * 2);
    return [x, y];
  });
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
  const area = `${path} L ${points[points.length - 1][0]} ${H - P} L ${points[0][0]} ${H - P} Z`;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[140px]">
        <defs>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((i) => (
          <line key={i} x1={P} x2={W - P} y1={P + (i * (H - P * 2)) / 2} y2={P + (i * (H - P * 2)) / 2} stroke="#f5f5f5" strokeWidth="1" />
        ))}
        <path d={area} fill="url(#revGrad)" />
        <path d={path} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.5" fill="white" stroke="#059669" strokeWidth="2" />
        ))}
      </svg>
      <div className="flex justify-between text-[11px] text-neutral-400 px-1 -mt-1">
        {data.map((_, i) => (
          <span key={i} className="flex-1 text-center">{`D${i + 1}`}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * Visualizes order counts by status in a donut chart with totals and percentages.
 * @param {Object} props - Component properties.
 * @param {Array<Object>} props.data - Order-status entries containing `label` and `value` fields.
 * @param {boolean} props.loading - Whether to display the loading placeholder.
 */
function StatusDonut({ data, loading }) {
  if (loading) return <div className="h-[180px] bg-neutral-100 rounded-xl animate-pulse" />;
  if (!data || data.length === 0 || data.every((d) => d.value === 0))
    return <div className="h-[180px] grid place-items-center text-sm text-neutral-400 border border-dashed rounded-xl">No orders to visualize</div>;

  const total = data.reduce((s, d) => s + d.value, 0);
  let acc = 0;
  const colors = { Pending: "#f59e0b", Confirmed: "#06b6d4", Processing: "#3b82f6", Shipped: "#8b5cf6", Delivered: "#10b981", Cancelled: "#ef4444" };

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0">
        <svg width="140" height="140" viewBox="0 0 42 42" className="-rotate-90">
          <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#f5f5f5" strokeWidth="5" />
          {data.map((seg) => {
            if (seg.value === 0) return null;
            const dash = (seg.value / total) * 100;
            const el = (
              <circle key={seg.label} cx="21" cy="21" r="15.915" fill="transparent" stroke={colors[seg.label] || "#111"} strokeWidth="5" strokeDasharray={`${dash} ${100 - dash}`} strokeDashoffset={-acc} strokeLinecap="round" />
            );
            acc += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div className="text-center">
            <div className="text-xl font-bold leading-none text-neutral-900">{total}</div>
            <div className="text-[11px] tracking-widest uppercase font-semibold text-neutral-500">orders</div>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-2 min-w-0">
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-2 text-sm">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colors[d.label] }} />
            <span className="flex-1 truncate text-neutral-700">{d.label}</span>
            <span className="font-semibold text-neutral-900">{d.value}</span>
            <span className="text-xs text-neutral-400">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Displays weekly values as proportional bars with labels and hover details.
 * @param {Array<{label: string, value: number}>} data - Weekly values to display.
 * @param {boolean} loading - Whether to show the loading state.
 * @returns {JSX.Element} The weekly bar chart, loading placeholder, or empty state.
 */
function WeeklyBars({ data, loading }) {
  if (loading) return <div className="h-[160px] bg-neutral-100 rounded-xl animate-pulse" />;
  if (!data || data.length === 0) return <div className="h-[160px] grid place-items-center text-sm text-neutral-400 border border-dashed rounded-xl">No weekly data</div>;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2 h-[120px] px-1">
        {data.map((d) => (
          <div key={d.label} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full flex justify-center" style={{ height: "100px" }}>
              <div className="w-full max-w-[36px] rounded-t-xl bg-neutral-900 hover:bg-black transition relative group" style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? "8px" : "2px", alignSelf: "flex-end" }}>
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold bg-neutral-900 text-white px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap">{d.value}</span>
              </div>
            </div>
            <span className="text-[11px] font-medium text-neutral-500">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Displays detailed information for a selected order in a dismissible modal.
 * @param {Object|null} order - The order whose details should be displayed.
 * @param {boolean} open - Whether the modal is visible.
 * @param {Function} onClose - Callback invoked when the modal is dismissed.
 * @returns {JSX.Element|null} The order details modal, or `null` when closed or no order is selected.
 */
function OrderModal({ order, open, onClose }) {
  if (!open || !order) return null;
  const status = (order.status || order.orderStatus || "").toLowerCase();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px]" />
      <div className="relative w-full max-w-[480px] bg-white rounded-[24px] shadow-2xl overflow-hidden animate-[slideUp_0.3s_ease]">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200 transition">
          <X className="w-4 h-4" />
        </button>
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white grid place-items-center"><ShoppingBag className="w-5 h-5" /></div>
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">Order</p>
              <p className="font-bold text-neutral-900">#{order._id.slice(-8).toUpperCase()}</p>
            </div>
            <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${statusStyles[status] || "bg-neutral-100 text-neutral-600"}`}>{order.status || order.orderStatus}</span>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1"><User className="w-3 h-3" /> Customer</div>
              <p className="text-sm font-semibold text-neutral-900 mt-1">{order.customerName || order.user?.name || "—"}</p>
              <p className="text-xs text-neutral-500">{order.customerEmail || order.user?.email || ""}</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</div>
              <p className="text-sm font-semibold text-neutral-900 mt-1">{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
              <p className="text-xs text-neutral-500">{new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
          </div>
          <div className="mt-4 rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
            <span className="text-sm text-neutral-500 flex items-center gap-2"><CreditCard className="w-4 h-4" /> Amount</span>
            <span className="text-lg font-bold text-neutral-900">₹{(order.amount ?? order.totalAmount ?? 0).toLocaleString("en-IN")}</span>
          </div>
          {order.items?.length > 0 && (
            <div className="mt-4 rounded-2xl border border-neutral-200 overflow-hidden">
              <div className="px-4 py-2 bg-neutral-50 border-b text-xs font-semibold text-neutral-600">{order.items.length} items</div>
              <div className="divide-y max-h-40 overflow-y-auto">
                {order.items.map((it, i) => (
                  <div key={i} className="px-4 py-3 flex justify-between text-sm">
                    <span className="truncate pr-4 text-neutral-700">{it.product?.name || it.name || "Item"} × {it.quantity || it.qty || 1}</span>
                    <span className="font-medium">₹{((it.price || 0) * (it.quantity || 1)).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button onClick={onClose} className="flex-1 h-11 rounded-full border border-neutral-200 font-medium text-sm hover:bg-neutral-50 transition">Close</button>
            <Link to="/admin/orders" onClick={onClose} className="flex-1 h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black grid place-items-center transition">View all orders</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Render the admin dashboard with summary metrics, order visualizations, insights, and recent-order status.
 */
export default function Dashboard() {
  // TODO: Add backend later — replace with API calls when ready
  // import API from "../../api/axios";
  // const STATS_ENDPOINT = "/admin/dashboard";
  // const ORDERS_ENDPOINT = "/order/admin/orders";
  const [stats] = useState(null);
  const [orders] = useState([]);
  const [loading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const recentOrders = useMemo(() => {
    // TODO: derive from stats?.recentOrders when backend ready
    return [];
  }, []);

  const graphOrders = useMemo(() => [], []);
  const revenueTrend = useMemo(() => [], []);
  const statusDistribution = useMemo(() => [], []);
  const weeklyOrders = useMemo(() => [], []);
  const totalRevenue = 0;
  const tableOrders = recentOrders;

  const fetchAll = () => {
    // TODO: Add API.get calls here later
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight text-neutral-900 leading-none">Dashboard</h1>
                <p className="text-sm text-neutral-500 mt-1.5">Live overview — charts from real orders ({graphOrders.length} orders)</p>
              </div>
              <button onClick={fetchAll} disabled={loading} className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white border border-neutral-200 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50 shrink-0">
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="Total Revenue" value={`₹${Number(totalRevenue).toLocaleString("en-IN")}`} sub={`Live total • ${graphOrders.length} orders`} loading={loading} icon={IndianRupee} accent="bg-emerald-50 text-emerald-700 border border-emerald-200" />
            <StatCard label="Orders" value={(stats?.ordersCount ?? 0).toString()} sub={`${graphOrders.length} total orders`} loading={loading} icon={ShoppingBag} accent="bg-blue-50 text-blue-700 border border-blue-200" />
            <StatCard label="Customers" value={(stats?.customersCount ?? 0).toString()} sub="Registered users" loading={loading} icon={Users} accent="bg-violet-50 text-violet-700 border border-violet-200" />
            <StatCard label="Products" value={(stats?.productsCount ?? 0).toString()} sub="In catalog" loading={loading} icon={Package} accent="bg-amber-50 text-amber-700 border border-amber-200" />
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-6">
            <div className="lg:col-span-2 bg-white rounded-[24px] border border-neutral-200 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-neutral-900 flex items-center gap-2"><BarChart3 className="w-4 h-4" /> Revenue Trend <span className="text-xs font-normal text-neutral-500">• last 7 days</span></h3>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">₹{Number(totalRevenue).toLocaleString("en-IN")} total</span>
              </div>
              <RevenueSparkline data={revenueTrend} loading={loading} />
            </div>
            <div className="bg-white rounded-[24px] border border-neutral-200 p-5 sm:p-6 shadow-sm">
              <h3 className="font-bold text-neutral-900 flex items-center gap-2 mb-4"><PieIcon className="w-4 h-4" /> Orders by Status</h3>
              <StatusDonut data={statusDistribution} loading={loading} />
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-8">
            <div className="lg:col-span-1 bg-white rounded-[24px] border border-neutral-200 p-5 sm:p-6 shadow-sm">
              <h3 className="font-bold text-neutral-900 flex items-center gap-2 mb-4"><Calendar className="w-4 h-4" /> Weekly Orders</h3>
              <WeeklyBars data={weeklyOrders} loading={loading} />
            </div>
            <div className="lg:col-span-2 bg-neutral-900 rounded-[24px] p-6 sm:p-7 text-white relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
              <div className="absolute -right-4 -bottom-8 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl" />
              <h3 className="font-bold flex items-center gap-2 relative"><TrendingUp className="w-4 h-4 text-emerald-400" /> Insights</h3>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-neutral-300 relative">
                <p>No orders yet — graphs will populate once you connect backend.</p>
                <p className="text-xs text-neutral-500">Add API calls in <code className="px-1 py-0.5 rounded bg-white/10 text-white">fetchAll()</code> when ready</p>
              </div>
              <Link to="/admin/orders" className="mt-6 inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-100 transition relative">
                View all orders <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-[24px] border border-neutral-200 overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-neutral-100">
              <h2 className="font-bold text-neutral-900 flex items-center gap-2">Recent Orders</h2>
              <Link to="/admin/orders" className="text-sm font-medium px-3 py-1.5 rounded-full bg-neutral-50 border border-neutral-200 hover:bg-white hover:border-neutral-900 transition">View all</Link>
            </div>
            <div className="py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-neutral-50 border border-neutral-200 grid place-items-center mx-auto mb-3"><Inbox className="w-6 h-6 text-neutral-400" /></div>
              <p className="font-medium text-neutral-900">No orders yet</p>
              <p className="text-sm text-neutral-500 mt-1">Recent orders will appear here once you connect backend.</p>
            </div>
          </div>
        </div>
      </div>
      <OrderModal order={selectedOrder} open={!!selectedOrder} onClose={() => setSelectedOrder(null)} />
      <style>{`@keyframes slideUp { from { transform: translateY(12px); opacity:0 } to { transform: translateY(0); opacity:1 } }`}</style>
    </>
  );
}
