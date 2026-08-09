import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import { ArrowLeft, Save, Upload, Pencil } from "lucide-react";

/**
 * Renders the product editing page for the selected product.
 * @returns {JSX.Element} The product editing interface.
 */
export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "", sku: "", category: "", price: "", stock: "" });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  useEffect(() => { fetchProduct(); }, []);

  const fetchProduct = async () => {
    try {
      const { data } = await API.get(`/product/product/${id}`);
      const p = data.product;
      setFormData({ name: p.name, description: p.description, sku: p.sku, category: p.category, price: p.price, stock: p.stock });
      setPreview(p.images?.[0]?.url || "");
    } catch (e) {
      toast.error("Failed to load product.");
    } finally { setLoading(false); }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  const setImageFile = (file) => {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };
  const handleImage = (e) => setImageFile(e.target.files[0]);
  const handleDrop = (e) => { e.preventDefault(); setDragActive(false); setImageFile(e.dataTransfer.files?.[0]); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const fd = new FormData();
      fd.append("name", formData.name);
      fd.append("description", formData.description);
      fd.append("sku", formData.sku);
      fd.append("category", formData.category);
      fd.append("price", formData.price);
      fd.append("stock", formData.stock);
      if (image) fd.append("image", image);
      await API.put(`/product/admin/product/${id}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Product updated successfully.");
      navigate("/admin/products");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update product.");
    } finally { setSaving(false); }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FCFCF9] pt-[72px] grid place-items-center">
          <div className="text-center">
            <span className="w-8 h-8 border-2 border-neutral-900/20 border-t-neutral-900 rounded-full animate-spin inline-block" />
            <p className="text-sm text-neutral-500 mt-3">Loading product…</p>
          </div>
        </div>
      </>
    );
  }

  const inputCls = "w-full h-11 px-4 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition";

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px] pb-16">
        <div className="max-w-4xl mx-auto px-5 sm:px-6">
          <button onClick={() => navigate("/admin/products")} className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-neutral-900 transition mt-6">
            <ArrowLeft className="w-4 h-4" /> Back to Products
          </button>

          <div className="mt-6 bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-blue-600 to-violet-500" />
            <div className="px-6 sm:px-8 py-7 border-b border-neutral-100">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full">
                <Pencil className="w-3.5 h-3.5" /> Editing Product
              </span>
              <h1 className="text-[26px] font-bold tracking-tight text-neutral-900 mt-3 truncate">{formData.name}</h1>
              <p className="text-sm text-neutral-500 mt-1">Update the details below. Fields marked with * are required.</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8">
              <div className="grid lg:grid-cols-[300px_1fr] gap-6">
                <div>
                  <label className="text-sm font-semibold text-neutral-900">Product Image</label>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    className={`mt-2 relative rounded-2xl border-2 border-dashed overflow-hidden transition ${dragActive ? "border-blue-500 bg-blue-50" : "border-neutral-200 bg-neutral-50/50"}`}
                  >
                    {preview ? <img src={preview} alt="Preview" className="w-full aspect-square object-cover" /> : <div className="flex flex-col items-center gap-2 py-10 text-center"><Upload className="w-8 h-8 text-neutral-300" /><p className="text-sm font-medium text-neutral-500">No image yet</p></div>}
                    <input type="file" accept="image/*" onChange={handleImage} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                  <p className="text-xs text-neutral-400 mt-2">Drag & drop or click to replace</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-neutral-900">Product Name *</label>
                    <input name="name" value={formData.name} onChange={handleChange} required className={`${inputCls} mt-1.5`} />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-neutral-900">Description *</label>
                    <textarea name="description" rows={4} value={formData.description} onChange={handleChange} required className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition mt-1.5 resize-none" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div><label className="text-sm font-semibold">SKU *</label><input name="sku" value={formData.sku} onChange={handleChange} required className={`${inputCls} mt-1.5`} /></div>
                    <div><label className="text-sm font-semibold">Category *</label><input name="category" value={formData.category} onChange={handleChange} required className={`${inputCls} mt-1.5`} /></div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-semibold">Price *</label>
                      <div className="relative mt-1.5"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">₹</span><input type="number" name="price" value={formData.price} onChange={handleChange} min="0" step="0.01" required className="w-full h-11 pl-8 pr-4 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5" /></div>
                    </div>
                    <div><label className="text-sm font-semibold">Stock *</label><input type="number" name="stock" value={formData.stock} onChange={handleChange} min="0" required className={`${inputCls} mt-1.5`} /></div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-neutral-100">
                <button type="button" onClick={() => navigate("/admin/products")} className="h-11 px-6 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50">Cancel</button>
                <button type="submit" disabled={saving} className="h-11 px-8 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black disabled:opacity-60 inline-flex items-center gap-2 shadow-lg">
                  {saving ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</> : <><Save className="w-4 h-4" /> Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
