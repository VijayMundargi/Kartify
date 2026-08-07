import React, { useEffect, useState } from "react";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";

// NOTE: adjust to your real endpoints.
const CATEGORIES_ENDPOINT = "/category/categories";
const CREATE_ENDPOINT = "/category/create";
const DELETE_ENDPOINT = (id) => `/category/delete/${id}`;

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await API.get(CATEGORIES_ENDPOINT);
      setCategories(data.categories || data || []);
    } catch (err) {
      console.error(err);
      setError("Couldn't load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const { data } = await API.post(CREATE_ENDPOINT, { name: newName.trim() });
      setCategories((prev) => [...prev, data.category || data]);
      setNewName("");
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Couldn't create category. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? Products in this category won't be deleted.`)) return;
    setDeletingId(id);
    try {
      await API.delete(DELETE_ENDPOINT(id));
      setCategories((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      console.error(err);
      alert("Couldn't delete category. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
                Categories
              </h1>
              <p className="text-sm text-neutral-500 mt-1">
                {loading ? "Loading…" : `${categories.length} categories`}
              </p>
            </div>

            <button
              onClick={() => setModalOpen(true)}
              className="text-sm font-medium px-4 py-2 rounded-lg bg-neutral-900 text-white hover:bg-neutral-700 transition-colors"
            >
              + Add Category
            </button>
          </div>

          {error && (
            <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
              {error}
              <button onClick={fetchCategories} className="font-medium underline">
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-16 bg-white border border-neutral-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl py-20 text-center">
              <p className="text-neutral-700 font-medium">No categories yet</p>
              <p className="text-neutral-400 text-sm mt-1">
                Create your first category to start organizing products.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="group bg-white border border-neutral-200 rounded-xl px-4 py-3.5 flex items-center justify-between hover:border-neutral-300 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{cat.name}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {cat.productsCount ?? 0} products
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(cat._id, cat.name)}
                    disabled={deletingId === cat._id}
                    aria-label={`Delete ${cat.name}`}
                    className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add category modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl border border-neutral-200 w-full max-w-sm p-6">
            <h2 className="font-semibold text-neutral-900 text-lg">New Category</h2>
            <form onSubmit={handleCreate} className="mt-4">
              <label htmlFor="cat-name" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Category name
              </label>
              <input
                id="cat-name"
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Electronics"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/10 focus:border-neutral-400 transition-colors"
              />
              <div className="flex gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 text-sm font-medium px-4 py-2.5 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !newName.trim()}
                  className="flex-1 text-sm font-medium px-4 py-2.5 rounded-lg bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors"
                >
                  {saving ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Categories;