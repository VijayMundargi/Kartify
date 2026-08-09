import React, { useEffect, useState, useMemo } from "react";
import Navbar from "../../../components/navbar/Navbar";
import { Search, Users, Shield, Ban, CheckCircle2, Calendar, ShoppingBag, Mail, RefreshCw, X, AlertTriangle, Phone } from "lucide-react";

/**
 * Extracts up to two uppercase initials from a name.
 * @param {string} [name=""] - The name from which to extract initials.
 * @return {string} The extracted uppercase initials.
 */
function initials(name = "") {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

/**
 * Retrieves the first available phone number from a customer record.
 * @param {Object} c - The customer record.
 * @return {string} The customer's phone number, or an empty string when none is available.
 */
function getPhone(c) {
  if (!c) return "";
  return (c.phone || c.phoneNumber || c.mobile || c.mobileNumber || c.contactNumber || c.contact || c.customerPhone || c.userPhone || c.shippingAddress?.phone || "").toString();
}

/**
 * Displays customer details in a modal dialog.
 * @param {Object|null} customer - The customer whose details are displayed.
 * @param {boolean} open - Whether the modal is visible.
 * @param {Function} onClose - Closes the modal.
 */
function CustomerModal({ customer, open, onClose }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => { document.body.style.overflow = "unset"; };
  }, [open]);

  if (!open || !customer) return null;
  const phone = getPhone(customer);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px]" />
      <div className="relative w-full max-w-[460px] bg-white rounded-[24px] shadow-2xl overflow-hidden animate-[slideUp_0.3s_ease]">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200">
          <X className="w-4 h-4" />
        </button>
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-neutral-900 text-white font-bold text-lg grid place-items-center shrink-0">{initials(customer.name)}</div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-neutral-900 truncate">{customer.name}</h3>
              <p className="text-sm text-neutral-500 flex items-center gap-1 truncate"><Mail className="w-3.5 h-3.5" /> {customer.email}</p>
              {phone && <p className="text-sm text-neutral-600 flex items-center gap-1 truncate"><Phone className="w-3.5 h-3.5" /> {phone}</p>}
            </div>
            <span className={`ml-auto shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${customer.blocked ? "bg-red-50 text-red-700 border-red-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>{customer.blocked ? "Blocked" : "Active"}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-6">
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1"><ShoppingBag className="w-3.5 h-3.5" /> Orders</div>
              <p className="text-2xl font-bold text-neutral-900 mt-1">{customer.ordersCount ?? 0}</p>
              <p className="text-xs text-neutral-500">Total placed</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Joined</div>
              <p className="text-sm font-semibold text-neutral-900 mt-1">{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}</p>
              <p className="text-xs text-neutral-500">{customer.createdAt ? new Date(customer.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : ""}</p>
            </div>
          </div>
          <div className="mt-4 rounded-2xl border border-neutral-200 p-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4"><span className="text-neutral-500 shrink-0">Customer ID</span><span className="font-mono font-medium text-neutral-900">#{customer._id.slice(-8).toUpperCase()}</span></div>
            <div className="flex justify-between gap-4"><span className="text-neutral-500 shrink-0 flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Phone</span><span className="font-medium text-neutral-900 text-right">{phone || "—"}</span></div>
            <div className="flex justify-between gap-4"><span className="text-neutral-500 shrink-0 flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email</span><span className="font-medium text-neutral-900 truncate text-right max-w-[200px]">{customer.email || "—"}</span></div>
            <div className="flex justify-between"><span className="text-neutral-500">Status</span><span className={`text-xs font-semibold px-2 py-1 rounded-full ${customer.blocked ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{customer.blocked ? "Blocked" : "Active"}</span></div>
          </div>
          <button onClick={onClose} className="w-full mt-6 h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black transition">Close</button>
        </div>
      </div>
    </div>
  );
}

/**
 * Displays a searchable, filterable customer management page with statistics, customer records, and detail views.
 */
export default function Customer() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");

  // TODO: Add backend later — plug endpoint here when ready
  // e.g. const { data } = await API.get("/customer/customers");
  const fetchCustomers = async () => {
    setLoading(true);
    setError(null);
    // Placeholder — add API call later
    // const { data } = await API.get("/customer/customers");
    // setCustomers(data.customers || []);
    setCustomers([]);
    setLoading(false);
  };

  useEffect(() => { fetchCustomers(); }, []);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch = !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()) || getPhone(c).includes(search);
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" && !c.blocked) || (statusFilter === "blocked" && c.blocked);
      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const stats = useMemo(() => ({ total: customers.length, active: customers.filter((c) => !c.blocked).length, blocked: customers.filter((c) => c.blocked).length }), [customers]);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight text-neutral-900 leading-none flex items-center gap-3">
                  Customers{!loading && <span className="px-3 py-1 rounded-full bg-neutral-900 text-white text-sm font-bold">{filtered.length}</span>}
                </h1>
                <p className="text-sm text-neutral-500 mt-1.5">Manage your customer base</p>
              </div>
              <button onClick={fetchCustomers} disabled={loading} className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white border border-neutral-200 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50 shrink-0">
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6 max-w-[560px]">
              <div className="rounded-2xl bg-neutral-900 text-white p-4"><div className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase opacity-80"><Users className="w-3.5 h-3.5" /> Total</div><p className="text-2xl font-bold mt-1">{loading ? "—" : stats.total}</p></div>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4"><div className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" /> Active</div><p className="text-2xl font-bold text-emerald-700 mt-1">{loading ? "—" : stats.active}</p></div>
              <div className="rounded-2xl bg-red-50 border border-red-200 p-4"><div className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-red-700"><Ban className="w-3.5 h-3.5" /> Blocked</div><p className="text-2xl font-bold text-red-700 mt-1">{loading ? "—" : stats.blocked}</p></div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input type="text" placeholder="Search by name, email or phone…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-11 pl-10 pr-10 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition" />
                {search && <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white border grid place-items-center hover:bg-neutral-50"><X className="w-3.5 h-3.5" /></button>}
              </div>
              <div className="flex gap-2">
                {[{ id: "all", label: "All" }, { id: "active", label: "Active" }, { id: "blocked", label: "Blocked" }].map((f) => (
                  <button key={f.id} onClick={() => setStatusFilter(f.id)} className={`px-4 py-2 rounded-full text-sm font-medium border capitalize transition ${statusFilter === f.id ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-900"}`}>{f.label}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-8">
          {error && <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3"><span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span><button onClick={fetchCustomers} className="font-semibold underline hover:no-underline">Retry</button></div>}
          <div className="bg-white rounded-[24px] border border-neutral-200 overflow-hidden shadow-sm">
            {loading ? <div className="p-5 space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-14 bg-neutral-100 rounded-xl animate-pulse" />)}</div> : filtered.length === 0 ? (
              <div className="py-20 text-center"><div className="w-14 h-14 rounded-2xl bg-neutral-50 border border-neutral-200 grid place-items-center mx-auto mb-3"><Users className="w-6 h-6 text-neutral-400" /></div><p className="font-semibold text-neutral-900">{search || statusFilter !== "all" ? "No matches" : "No customers yet"}</p><p className="text-sm text-neutral-500 mt-1">{search ? `No results for "${search}"` : "Customers will appear here once they sign up."}</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs font-semibold tracking-widest uppercase text-neutral-500 border-b border-neutral-100 bg-neutral-50/60"><th className="px-5 sm:px-6 py-3">Customer</th><th className="px-5 py-3">Contact</th><th className="px-5 py-3">Orders</th><th className="px-5 py-3">Joined</th><th className="px-5 sm:px-6 py-3">Status</th></tr></thead>
                  <tbody>
                    {filtered.map((customer) => {
                      const phone = getPhone(customer);
                      return (
                        <tr key={customer._id} onClick={() => setSelected(customer)} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60 cursor-pointer transition group">
                          <td className="px-5 sm:px-6 py-3.5"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-neutral-900 text-white text-xs font-bold grid place-items-center shrink-0 group-hover:scale-105 transition">{initials(customer.name)}</div><span className="font-semibold text-neutral-900">{customer.name}</span></div></td>
                          <td className="px-5 py-3.5"><div className="space-y-0.5"><span className="flex items-center gap-1.5 text-neutral-700"><Mail className="w-3.5 h-3.5 text-neutral-400" /> {customer.email || "—"}</span><span className={`flex items-center gap-1.5 text-xs ${phone ? "text-neutral-600" : "text-neutral-400"}`}><Phone className="w-3 h-3" /> {phone || "No phone"}</span></div></td>
                          <td className="px-5 py-3.5"><span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-semibold"><ShoppingBag className="w-3.5 h-3.5" /> {customer.ordersCount ?? 0}</span></td>
                          <td className="px-5 py-3.5 text-neutral-500 whitespace-nowrap text-xs"><span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}</span></td>
                          <td className="px-5 sm:px-6 py-3.5"><span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${customer.blocked ? "bg-red-50 text-red-700 border-red-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>{customer.blocked ? <Ban className="w-3 h-3" /> : <Shield className="w-3 h-3" />}{customer.blocked ? "Blocked" : "Active"}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {!loading && filtered.length > 0 && <p className="text-center text-xs text-neutral-400 mt-4">Showing {filtered.length} of {customers.length} customers • Click row for details</p>}
        </div>
      </div>
      <CustomerModal customer={selected} open={!!selected} onClose={() => setSelected(null)} />
      <style>{`@keyframes slideUp { from { transform: translateY(12px); opacity:0 } to { transform: translateY(0); opacity:1 } }`}</style>
    </>
  );
}
