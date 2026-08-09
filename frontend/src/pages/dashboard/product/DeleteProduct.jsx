import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import { ArrowLeft, AlertTriangle, Trash2, X } from "lucide-react";

/**
 * Renders the admin interface for reviewing and permanently deleting a product.
 */
export default function DeleteProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => { fetchProduct(); }, []);

  const fetchProduct = async () => {
    try {
      const { data } = await API.get(`/product/product/${id}`);
      setProduct(data.product);
    } catch (e) {
      toast.error("Failed to load product.");
      navigate("/admin/products");
    } finally { setLoading(false); }
  };

  const openModal = () => { setConfirmText(""); setModalOpen(true); };
  const closeModal = () => { if (!deleting) setModalOpen(false); };

  useEffect(() => {
    if (modalOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => (document.body.style.overflow = "unset");
  }, [modalOpen]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await API.delete(`/product/admin/product/${id}`);
      toast.success("Product deleted successfully.");
      navigate("/admin/products");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to delete product.");
    } finally { setDeleting(false); setModalOpen(false); }
  };

  const isConfirmed = confirmText.trim().toLowerCase() === "delete";

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FCFCF9] pt-[72px] grid place-items-center">
          <div className="text-center"><span className="w-8 h-8 border-2 border-red-200 border-t-red-600 rounded-full animate-spin inline-block" /><p className="text-sm text-neutral-500 mt-3">Loading product…</p></div>
        </div>
      </>
    );
  }
  if (!product) return null;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px] pb-16">
        <div className="max-w-2xl mx-auto px-5 sm:px-6">
          <button onClick={() => navigate("/admin/products")} className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-neutral-900 transition mt-6">
            <ArrowLeft className="w-4 h-4" /> Back to Products
          </button>

          <div className="mt-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full">
              <AlertTriangle className="w-3.5 h-3.5" /> Delete Product
            </span>
            <h1 className="text-[26px] font-bold tracking-tight text-neutral-900 mt-3">Remove "{product.name}"?</h1>
            <p className="text-sm text-neutral-500 mt-1">Review the details below before permanently deleting this product.</p>
          </div>

          <div className="mt-6 bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row">
              <img src={product.images?.[0]?.url || "https://via.placeholder.com/300"} alt={product.name} className="w-full sm:w-48 h-48 object-cover sm:border-r border-neutral-100" />
              <div className="p-6 flex-1">
                <h2 className="font-bold text-lg leading-tight text-neutral-900">{product.name}</h2>
                <p className="text-sm text-neutral-500 line-clamp-2 mt-1">{product.description}</p>
                <div className="flex flex-wrap gap-2 mt-4">
                  <span className="px-3 py-1 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-medium">SKU: {product.sku}</span>
                  <span className="px-3 py-1 rounded-full bg-neutral-50 border border-neutral-200 text-xs font-medium">{product.category}</span>
                  <span className="px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-bold">Stock: {product.stock}</span>
                </div>
                <p className="text-xl font-bold mt-4">₹{Number(product.price).toLocaleString("en-IN")}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 flex gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-red-200 grid place-items-center shrink-0"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
            <div>
              <h3 className="font-bold text-red-700 text-sm">This action cannot be undone</h3>
              <p className="text-sm text-red-700/70 mt-1 leading-relaxed">Deleting removes the product, its image and stock permanently. Existing orders keep a historical copy.</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button onClick={() => navigate("/admin/products")} className="h-11 px-6 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50">Cancel</button>
            <button onClick={openModal} className="h-11 px-6 rounded-full bg-red-600 text-white font-semibold text-sm hover:bg-red-700 inline-flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete Product</button>
          </div>
        </div>
      </div>

      {/* Single modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={closeModal} className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-[440px] bg-white rounded-[24px] shadow-2xl p-6 sm:p-7 animate-[slideUp_0.3s_ease]">
            <button onClick={closeModal} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200"><X className="w-4 h-4" /></button>
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 grid place-items-center mb-4"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
            <h3 className="text-lg font-bold text-neutral-900">Confirm deletion</h3>
            <p className="text-sm text-neutral-500 mt-1 leading-relaxed">Type <span className="font-mono font-bold text-neutral-900">delete</span> to permanently remove <b>"{product.name}"</b>.</p>
            <input autoFocus value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Type delete to confirm" className="w-full h-11 px-4 mt-4 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10" />
            <div className="flex gap-3 mt-6">
              <button onClick={closeModal} className="flex-1 h-11 rounded-full border border-neutral-200 font-medium text-sm hover:bg-neutral-50">Cancel</button>
              <button disabled={!isConfirmed || deleting} onClick={handleDelete} className="flex-1 h-11 rounded-full bg-red-600 text-white font-semibold text-sm hover:bg-red-700 disabled:opacity-40 inline-flex items-center justify-center gap-2">
                {deleting ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Deleting…</> : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes slideUp{from{transform:translateY(12px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </>
  );
}
