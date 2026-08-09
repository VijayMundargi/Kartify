import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import { Search, Plus, Pencil, Trash2, Package, IndianRupee, AlertTriangle, Boxes } from "lucide-react";

/**
 * Displays an admin dashboard for viewing, searching, and managing products.
 */
export default function Product() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/product/admin/product");
      setProducts(data.product || data.products || data.data || []);
    } catch (err) {
      toast.error("Failed to load products.");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [products, search]);

  // DYNAMIC stats — recalculates on every products change (live, not static)
  const stats = useMemo(() => {
    const total = products.length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const inventoryValue = products.reduce((sum, p) => sum + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
    const filteredValue = filtered.reduce((sum, p) => sum + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
    return { total, outOfStock, lowStock, inventoryValue, filteredValue };
  }, [products, filtered]);

  const stockStyle = (stock) => {
    if (stock === 0) return "bg-red-50 text-red-700 border-red-200";
    if (stock <= 5) return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px] pb-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 py-7">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase bg-neutral-900 text-white px-3 py-1 rounded-full">
                <Boxes className="w-3.5 h-3.5" /> Catalog
              </span>
              <h1 className="text-[28px] font-bold tracking-tight text-neutral-900 mt-3">Product Management</h1>
              <p className="text-sm text-neutral-500 mt-1">
                {loading ? "Loading..." : `${stats.total} products in your store`}
              </p>
            </div>
            <Link
              to="/admin/create-product"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-neutral-900 text-white text-sm font-semibold hover:bg-black transition shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Product
            </Link>
          </div>

          {/* Stats — now truly dynamic */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="rounded-2xl border bg-white border-neutral-200 p-4 hover:border-neutral-300 hover:shadow-sm transition">
              <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">Total Products</p>
              {loading ? (
                <div className="h-6 w-12 bg-neutral-100 rounded-full animate-pulse mt-2" />
              ) : (
                <p className="text-xl font-bold mt-1 text-neutral-900">{stats.total}</p>
              )}
              <p className="text-xs text-neutral-500 mt-0.5">{filtered.length !== stats.total ? `${filtered.length} filtered` : "All items"}</p>
            </div>

            <div className="rounded-2xl border bg-white border-neutral-200 p-4 hover:border-neutral-300 hover:shadow-sm transition">
              <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">Inventory Value</p>
              {loading ? (
                <div className="h-6 w-24 bg-neutral-100 rounded-full animate-pulse mt-2" />
              ) : (
                <p className="text-xl font-bold mt-1 text-neutral-900">₹{stats.inventoryValue.toLocaleString("en-IN")}</p>
              )}
              <p className="text-xs text-neutral-500 mt-0.5">
                {search ? `Filtered: ₹${stats.filteredValue.toLocaleString("en-IN")}` : "Stock × price • live"}
              </p>
            </div>

            <div className="rounded-2xl border bg-amber-50 border-amber-200 p-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">Low Stock</p>
              {loading ? (
                <div className="h-6 w-8 bg-amber-100 rounded-full animate-pulse mt-2" />
              ) : (
                <p className="text-xl font-bold mt-1 text-amber-600">{stats.lowStock}</p>
              )}
              <p className="text-xs text-neutral-500 mt-0.5">≤ 5 units</p>
            </div>

            <div className="rounded-2xl border bg-red-50 border-red-200 p-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">Out of Stock</p>
              {loading ? (
                <div className="h-6 w-8 bg-red-100 rounded-full animate-pulse mt-2" />
              ) : (
                <p className="text-xl font-bold mt-1 text-red-600">{stats.outOfStock}</p>
              )}
              <p className="text-xs text-neutral-500 mt-0.5">Need restock</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative max-w-sm mb-4">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU, or category"
              className="w-full h-11 pl-10 pr-4 bg-white border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
            />
          </div>

          {/* Table */}
          <div className="bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-neutral-50/80 border-b border-neutral-200 text-xs font-semibold tracking-widest uppercase text-neutral-500">
                    <th className="px-5 py-3 text-left">Product</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-left">Price</th>
                    <th className="px-4 py-3 text-left">Stock</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading &&
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-neutral-100">
                        <td colSpan={5} className="px-5 py-4">
                          <div className="flex gap-3 animate-pulse">
                            <div className="w-12 h-12 rounded-xl bg-neutral-100" />
                            <div className="flex-1 space-y-2">
                              <div className="h-3 w-1/3 bg-neutral-100 rounded-full" />
                              <div className="h-3 w-1/5 bg-neutral-50 rounded-full" />
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-16 text-center">
                        <div className="w-12 h-12 rounded-xl bg-neutral-50 border grid place-items-center mx-auto mb-3">
                          <Package className="w-6 h-6 text-neutral-400" />
                        </div>
                        <p className="font-medium text-neutral-900">{search ? "No products match your search" : "No products yet"}</p>
                        {!search && (
                          <Link to="/admin/create-product" className="inline-flex mt-3 px-5 py-2 rounded-full bg-neutral-900 text-white text-sm font-medium">
                            Add your first product
                          </Link>
                        )}
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    filtered.map((product) => (
                      <tr key={product._id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60 transition">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.images?.[0]?.url || "https://via.placeholder.com/64"}
                              alt={product.name}
                              className="w-12 h-12 rounded-xl object-cover border border-neutral-200 bg-neutral-50"
                            />
                            <div>
                              <p className="font-semibold leading-tight text-neutral-900 line-clamp-1">{product.name}</p>
                              <p className="text-xs text-neutral-500">SKU: {product.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-3 py-1 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-medium">{product.category}</span>
                        </td>
                        <td className="px-4 py-3 font-bold">₹{Number(product.price).toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${stockStyle(product.stock)}`}>
                            {product.stock === 0 ? "Out of stock" : `${product.stock} in stock`}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <Link
                              to={`/admin/products/edit/${product._id}`}
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-neutral-200 text-xs font-medium hover:border-neutral-900 hover:bg-neutral-50 transition"
                            >
                              <Pencil className="w-3.5 h-3.5" /> Edit
                            </Link>
                            <Link
                              to={`/admin/products/delete/${product._id}`}
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-medium hover:bg-red-100 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
          {!loading && (
            <p className="text-center text-xs text-neutral-400 mt-4">
              Showing {filtered.length} of {products.length} products • Inventory value live: ₹{stats.inventoryValue.toLocaleString("en-IN")}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
