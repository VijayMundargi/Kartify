import React, { useEffect, useState, useMemo } from "react";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import { Search, Plus, Trash2, Tag, Package, X, AlertTriangle, Loader2, FolderOpen } from "lucide-react";

const CATEGORIES_ENDPOINT = "/category/categories";
const CREATE_ENDPOINT = "/category/create";
const DELETE_ENDPOINT = (id) => `/category/delete/${id}`;

/**
 * Displays modal content with a dismissible backdrop and scroll locking.
 * @param {Object} props - Modal properties.
 * @param {boolean} props.open - Whether the modal is visible.
 * @param {Function} props.onClose - Callback invoked when the modal is dismissed.
 * @param {React.ReactNode} props.children - Content rendered inside the modal.
 * @returns {React.ReactElement|null} The modal element when open, otherwise `null`.
 */
function AppModal({ open, onClose, children }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] animate-[fadeIn_0.2s_ease]" />
      <div className="relative w-full max-w-[440px] bg-white rounded-[24px] shadow-2xl overflow-hidden animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200 transition">
          <X className="w-4 h-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

/**
 * Displays and manages product categories.
 *
 * @return {JSX.Element} The categories page interface.
 */
export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  // single modal state — handles both create and delete
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'delete'
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [targetCat, setTargetCat] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await API.get(CATEGORIES_ENDPOINT);
      // no static fallback — only real API data
      const list = data.categories ?? data.data ?? data ?? [];
      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Couldn't load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories.filter((c) => c.name?.toLowerCase().includes(q));
  }, [categories, search]);

  const openCreate = () => {
    setNewName("");
    setModalMode("create");
  };

  const openDelete = (cat) => {
    setTargetCat(cat);
    setModalMode("delete");
  };

  const closeModal = () => {
    if (saving || deletingId) return;
    setModalMode(null);
    setTargetCat(null);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) {
      toast.error("Category name is required");
      return;
    }
    // prevent duplicate (client side check, no static data)
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      toast.error("Category already exists");
      return;
    }
    setSaving(true);
    try {
      const { data } = await API.post(CREATE_ENDPOINT, { name });
      const created = data.category || data.data || data;
      // if API returns created doc, use it; otherwise refetch
      if (created && created._id) {
        setCategories((prev) => [...prev, created]);
      } else {
        await fetchCategories();
      }
      toast.success(`"${name}" created`);
      setModalMode(null);
      setNewName("");
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Couldn't create category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!targetCat) return;
    setDeletingId(targetCat._id);
    try {
      await API.delete(DELETE_ENDPOINT(targetCat._id));
      setCategories((prev) => prev.filter((c) => c._id !== targetCat._id));
      toast.success(`"${targetCat.name}" deleted`);
      setModalMode(null);
      setTargetCat(null);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Couldn't delete category");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Header */}
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight text-neutral-900 leading-none">Categories</h1>
                <p className="text-sm text-neutral-500 mt-1.5">
                  {loading ? "Loading…" : `${categories.length} ${categories.length === 1 ? "category" : "categories"} • fully dynamic from API`}
                </p>
              </div>
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-neutral-900 text-white text-sm font-semibold hover:bg-black transition shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" /> Add Category
              </button>
            </div>

            {/* Search — client side filter, no static data */}
            <div className="mt-6 relative max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="w-full h-11 pl-10 pr-4 bg-neutral-50 border border-neutral-200 rounded-full text-sm placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white border grid place-items-center hover:bg-neutral-50">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-8">
          {error && (
            <div className="mb-6 flex items-center justify-between text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> {error}
              </span>
              <button onClick={fetchCategories} className="font-semibold underline hover:no-underline">
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-[88px] bg-white border border-neutral-200 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-[24px] py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-neutral-50 border border-neutral-200 grid place-items-center mx-auto mb-4">
                {search ? <Search className="w-6 h-6 text-neutral-400" /> : <FolderOpen className="w-6 h-6 text-neutral-400" />}
              </div>
              <p className="font-semibold text-neutral-900">{search ? `No results for "${search}"` : "No categories yet"}</p>
              <p className="text-sm text-neutral-500 mt-1 max-w-sm mx-auto">
                {search ? "Try a different search term." : "Create your first category to start organizing products. No static data — everything comes from your API."}
              </p>
              {!search && (
                <button onClick={openCreate} className="mt-5 px-6 py-2.5 rounded-full bg-neutral-900 text-white text-sm font-semibold hover:bg-black transition">
                  Create category
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((cat) => (
                  <div
                    key={cat._id}
                    className="group bg-white border border-neutral-200 rounded-2xl p-4 flex items-center gap-3 hover:border-neutral-300 hover:shadow-sm transition"
                  >
                    <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white grid place-items-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-neutral-900 truncate text-sm">{cat.name}</p>
                      <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5">
                        <Package className="w-3 h-3" /> {cat.productsCount ?? cat.productCount ?? 0} products
                      </p>
                    </div>
                    <button
                      onClick={() => openDelete(cat)}
                      disabled={deletingId === cat._id}
                      aria-label={`Delete ${cat.name}`}
                      className="w-8 h-8 rounded-full bg-neutral-50 border border-neutral-200 grid place-items-center text-neutral-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition disabled:opacity-40"
                    >
                      {deletingId === cat._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-center text-xs text-neutral-400 mt-6">
                Showing {filtered.length} of {categories.length} categories {search && `• filtered by "${search}"`}
              </p>
            </>
          )}
        </div>
      </div>

      {/* ── SINGLE MODAL handles both Create & Delete ── */}
      <AppModal open={!!modalMode} onClose={closeModal}>
        {modalMode === "create" && (
          <div className="p-6 sm:p-7">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white grid place-items-center mb-4">
              <Plus className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900">New Category</h2>
            <p className="text-sm text-neutral-500 mt-1">Create a new category — it will be saved via API, no static data.</p>
            <form onSubmit={handleCreate} className="mt-5">
              <label htmlFor="cat-name" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Category name
              </label>
              <input
                id="cat-name"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Electronics"
                className="w-full h-11 px-4 rounded-xl border border-neutral-200 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition"
              />
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={closeModal} className="flex-1 h-11 rounded-full border border-neutral-200 font-medium text-sm hover:bg-neutral-50 transition">
                  Cancel
                </button>
                <button type="submit" disabled={saving || !newName.trim()} className="flex-1 h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {saving ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        )}

        {modalMode === "delete" && targetCat && (
          <div className="p-6 sm:p-7">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 grid place-items-center mb-4">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900">Delete "{targetCat.name}"?</h2>
            <p className="text-sm text-neutral-500 mt-1 leading-relaxed">Products in this category won't be deleted, but the category will be removed permanently.</p>
            <div className="flex gap-3 mt-6">
              <button onClick={closeModal} disabled={!!deletingId} className="flex-1 h-11 rounded-full border border-neutral-200 font-medium text-sm hover:bg-neutral-50 disabled:opacity-40 transition">
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={!!deletingId}
                className="flex-1 h-11 rounded-full bg-red-600 text-white font-semibold text-sm hover:bg-red-700 disabled:opacity-60 flex items-center justify-center gap-2 transition"
              >
                {deletingId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {deletingId ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        )}
      </AppModal>

      <style>{`
        @keyframes slideUp { from { transform: translateY(12px); opacity:0 } to { transform: translateY(0); opacity:1 } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
      `}</style>
    </>
  );
}
