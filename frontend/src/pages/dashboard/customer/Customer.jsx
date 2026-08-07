import React, { useEffect, useState } from "react";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";

// NOTE: adjust to your real endpoint.
const CUSTOMERS_ENDPOINT = "/customer/customers";

function initials(name = "") {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Customer() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  const fetchCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await API.get(CUSTOMERS_ENDPOINT);
      setCustomers(data.customers || data || []);
    } catch (err) {
      console.error(err);
      setError("Couldn't load customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filtered = customers.filter(
    (c) =>
      !search ||
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
                Customers
              </h1>
              <p className="text-sm text-neutral-500 mt-1">
                {loading ? "Loading…" : `${filtered.length} customers`}
              </p>
            </div>

            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 px-3.5 py-2 text-sm rounded-lg border border-neutral-200 bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-300 transition-colors"
            />
          </div>

          {error && (
            <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
              {error}
              <button onClick={fetchCustomers} className="font-medium underline">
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
                No customers found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-neutral-500 border-b border-neutral-100">
                      <th className="px-5 py-3 font-medium">Customer</th>
                      <th className="px-5 py-3 font-medium">Email</th>
                      <th className="px-5 py-3 font-medium">Orders</th>
                      <th className="px-5 py-3 font-medium">Joined</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((customer) => (
                      <tr key={customer._id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-neutral-900 text-white text-xs font-medium flex items-center justify-center shrink-0">
                              {initials(customer.name)}
                            </div>
                            <span className="font-medium text-neutral-900">{customer.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-neutral-600">{customer.email}</td>
                        <td className="px-5 py-3 text-neutral-600">{customer.ordersCount ?? 0}</td>
                        <td className="px-5 py-3 text-neutral-500">
                          {new Date(customer.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                              customer.blocked
                                ? "bg-red-50 text-red-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {customer.blocked ? "Blocked" : "Active"}
                          </span>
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

export default Customer;