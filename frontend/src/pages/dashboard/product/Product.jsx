import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { toast } from "react-toastify";

function Product() {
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
      setProducts(data.product || []);
    } catch (err) {
      console.error(err);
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

  const stats = useMemo(() => {
    const total = products.length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const lowStock = products.filter(
      (p) => p.stock > 0 && p.stock <= 5
    ).length;
    const inventoryValue = products.reduce(
      (sum, p) => sum + (Number(p.price) || 0) * (Number(p.stock) || 0),
      0
    );
    return { total, outOfStock, lowStock, inventoryValue };
  }, [products]);

  const stockBadge = (stock) => {
    if (stock === 0) return "badge-error";
    if (stock <= 5) return "badge-warning";
    return "badge-success";
  };

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-base-200/60 pt-24 pb-16 px-5 md:px-8">
        <div className="max-w-6xl mx-auto">

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-primary text-xs font-semibold uppercase tracking-wider bg-primary/10 px-2.5 py-1 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M2 4a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H3a1 1 0 01-1-1V4zM10 4a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V4zM2 12a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H3a1 1 0 01-1-1v-2zM10 12a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1v-2z" />
                </svg>
                Catalog
              </span>
              <h1 className="text-2xl font-bold mt-3 text-base-content">
                Product Management
              </h1>
              <p className="text-base-content/60 text-sm mt-1">
                {stats.total} product{stats.total === 1 ? "" : "s"} in your
                store
              </p>
            </div>

            <Link to="/admin/create-product" className="btn btn-primary">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
              </svg>
              Add Product
            </Link>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body p-4">
                <p className="text-xs text-base-content/50 font-medium">
                  Total Products
                </p>
                <p className="text-xl font-bold">{stats.total}</p>
              </div>
            </div>
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body p-4">
                <p className="text-xs text-base-content/50 font-medium">
                  Inventory Value
                </p>
                <p className="text-xl font-bold">
                  ₹{stats.inventoryValue.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body p-4">
                <p className="text-xs text-base-content/50 font-medium">
                  Low Stock
                </p>
                <p className="text-xl font-bold text-warning">
                  {stats.lowStock}
                </p>
              </div>
            </div>
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body p-4">
                <p className="text-xs text-base-content/50 font-medium">
                  Out of Stock
                </p>
                <p className="text-xl font-bold text-error">
                  {stats.outOfStock}
                </p>
              </div>
            </div>
          </div>

          {/* Search */}
          <div className="mb-4">
            <label className="input input-bordered flex items-center gap-2 max-w-sm bg-base-100">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 text-base-content/40"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="text"
                placeholder="Search by name, SKU, or category"
                className="grow"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>

          {/* Table */}
          <div className="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr className="bg-base-200/60 text-xs uppercase tracking-wide text-base-content/50">
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading &&
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={5}>
                          <div className="flex items-center gap-3 py-2">
                            <div className="skeleton w-12 h-12 rounded-lg shrink-0"></div>
                            <div className="flex-1 space-y-2">
                              <div className="skeleton h-3 w-1/3"></div>
                              <div className="skeleton h-3 w-1/5"></div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <div className="flex flex-col items-center gap-2 py-14 text-center">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-10 w-10 text-base-content/20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25a1.125 1.125 0 001.125-1.125v-.75A1.125 1.125 0 0020.625 4.5H3.375A1.125 1.125 0 002.25 5.625v.75A1.125 1.125 0 003.375 7.5z"
                            />
                          </svg>
                          <p className="font-medium text-base-content/70">
                            {search
                              ? "No products match your search"
                              : "No products yet"}
                          </p>
                          {!search && (
                            <Link
                              to="/admin/create-product"
                              className="btn btn-primary btn-sm mt-1"
                            >
                              Add your first product
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    filtered.map((product) => (
                      <tr key={product._id} className="hover">
                        <td>
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                product.images?.[0]?.url ||
                                "https://via.placeholder.com/64"
                              }
                              alt={product.name}
                              className="w-12 h-12 rounded-lg object-cover border border-base-300"
                            />
                            <div>
                              <p className="font-semibold leading-tight">
                                {product.name}
                              </p>
                              <p className="text-xs text-base-content/40">
                                SKU: {product.sku}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="badge badge-outline">
                            {product.category}
                          </span>
                        </td>

                        <td className="font-semibold">₹{product.price}</td>

                        <td>
                          <span
                            className={`badge ${stockBadge(product.stock)}`}
                          >
                            {product.stock === 0
                              ? "Out of stock"
                              : `${product.stock} in stock`}
                          </span>
                        </td>

                        <td>
                          <div className="flex justify-end gap-2">
                            <Link
                              to={`/admin/products/edit/${product._id}`}
                              className="btn btn-ghost btn-sm"
                              title="Edit product"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793z" />
                                <path d="M11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                              </svg>
                              Edit
                            </Link>

                            <Link
                              to={`/admin/products/delete/${product._id}`}
                              className="btn btn-ghost btn-sm text-error"
                              title="Delete product"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.808a2.75 2.75 0 002.741-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              Delete
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Product;