import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../api/axios";
import Navbar from "../../components/navbar/Navbar";

// NOTE: adjust this endpoint to whatever your backend actually exposes.
// It's expected to return: { revenue, ordersCount, customersCount, productsCount, recentOrders: [] }
const STATS_ENDPOINT = "/admin/dashboard";

function StatCard({ label, value, icon, loading }) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-neutral-500">{label}</span>
        <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-500">
          {icon}
        </div>
      </div>
      {loading ? (
        <div className="h-7 w-20 bg-neutral-200 rounded animate-pulse mt-3" />
      ) : (
        <p className="text-2xl font-semibold text-neutral-900 mt-2">{value}</p>
      )}
    </div>
  );
}

const statusStyles = {
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-blue-50 text-blue-700",
  shipped: "bg-violet-50 text-violet-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
};

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await API.get(STATS_ENDPOINT);
        setStats(data);
      } catch (err) {
        console.error(err);
        setError("Couldn't load dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const recentOrders = stats?.recentOrders || [];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
              Dashboard
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              An overview of your store's performance.
            </p>
          </div>

          {error && (
            <div className="mb-6 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            <StatCard
              label="Total Revenue"
              value={`₹${(stats?.revenue || 0).toLocaleString("en-IN")}`}
              loading={loading}
              icon={
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V6m0 10v2m0-16a9 9 0 100 18 9 9 0 000-18z" />
                </svg>
              }
            />
            <StatCard
              label="Orders"
              value={stats?.ordersCount ?? 0}
              loading={loading}
              icon={
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              }
            />
            <StatCard
              label="Customers"
              value={stats?.customersCount ?? 0}
              loading={loading}
              icon={
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-4a4 4 0 11-8 0 4 4 0 018 0zm6 0a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              }
            />
            <StatCard
              label="Products"
              value={stats?.productsCount ?? 0}
              loading={loading}
              icon={
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m-8-4l8 4m0 10V11" />
                </svg>
              }
            />
          </div>

          {/* Recent orders */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
              <h2 className="font-semibold text-neutral-900">Recent Orders</h2>
              <Link
                to="/admin/orders"
                className="text-sm font-medium text-neutral-500 hover:text-neutral-900 transition-colors"
              >
                View all
              </Link>
            </div>

            {loading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-10 bg-neutral-100 rounded animate-pulse" />
                ))}
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="py-16 text-center text-neutral-400 text-sm">
                No orders yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-neutral-500 border-b border-neutral-100">
                      <th className="px-5 py-3 font-medium">Order ID</th>
                      <th className="px-5 py-3 font-medium">Customer</th>
                      <th className="px-5 py-3 font-medium">Amount</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order._id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60">
                        <td className="px-5 py-3 font-medium text-neutral-900">
                          #{order._id.slice(-6).toUpperCase()}
                        </td>
                        <td className="px-5 py-3 text-neutral-600">{order.customerName}</td>
                        <td className="px-5 py-3 text-neutral-900">₹{order.amount}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${
                              statusStyles[order.status] || "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-neutral-500">
                          {new Date(order.createdAt).toLocaleDateString()}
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

export default Dashboard;