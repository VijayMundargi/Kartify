import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import { ArrowLeft, Plus, Upload, X, Image as ImageIcon, Sparkles } from "lucide-react";

/**
 * Renders the administrator form for creating a product listing with required details and an image upload.
 */
export default function AddProduct() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sku: "",
    category: "",
    price: "",
    stock: "",
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const setImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please select an image file");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB");
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleImage = (e) => setImageFile(e.target.files[0]);
  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    setImageFile(e.dataTransfer.files?.[0]);
  };
  const clearImage = () => {
    setImage(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) return toast.error("Please add a product image.");
    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("name", formData.name);
      fd.append("description", formData.description);
      fd.append("sku", formData.sku);
      fd.append("category", formData.category);
      fd.append("price", formData.price);
      fd.append("stock", formData.stock);
      fd.append("image", image);
      await API.post("/product/admin/createProduct", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Product created successfully!");
      navigate("/admin/products");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create product.");
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full h-11 px-4 bg-white border border-neutral-200 rounded-xl text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition";

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#FCFCF9] pt-[72px] pb-16">
        <div className="max-w-4xl mx-auto px-5 sm:px-6">
          <button
            onClick={() => navigate("/admin/products")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-neutral-900 transition mt-6"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Products
          </button>

          <div className="mt-6 bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-neutral-900 via-neutral-700 to-neutral-300" />
            <div className="px-6 sm:px-8 py-7 border-b border-neutral-100">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase bg-neutral-900 text-white px-3 py-1 rounded-full">
                <Plus className="w-3.5 h-3.5" /> New Product
              </span>
              <h1 className="text-[26px] font-bold tracking-tight text-neutral-900 mt-3">Add a product</h1>
              <p className="text-sm text-neutral-500 mt-1">Fill in the details. Fields marked with * are required.</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8">
              <div className="grid lg:grid-cols-[300px_1fr] gap-6">
                {/* Image */}
                <div>
                  <label className="text-sm font-semibold text-neutral-900">Product Image *</label>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    className={`mt-2 relative rounded-2xl border-2 border-dashed transition overflow-hidden ${dragActive ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 bg-neutral-50/50"} ${preview ? "p-0" : "p-6"}`}
                  >
                    {preview ? (
                      <div className="relative">
                        <img src={preview} alt="Preview" className="w-full aspect-square object-cover" />
                        <button type="button" onClick={clearImage} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white border shadow grid place-items-center hover:bg-neutral-50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center gap-2 py-6">
                        <div className="w-12 h-12 rounded-xl bg-white border border-neutral-200 grid place-items-center">
                          <Upload className="w-5 h-5 text-neutral-400" />
                        </div>
                        <p className="text-sm font-medium text-neutral-700">Drag & drop or browse</p>
                        <p className="text-xs text-neutral-500">PNG or JPG, up to 5MB</p>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={handleImage} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                  <p className="text-xs text-neutral-400 mt-2 flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Square image looks best</p>
                </div>

                {/* Fields */}
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-neutral-900">Product Name *</label>
                    <input name="name" placeholder="e.g. Wireless Mechanical Keyboard" value={formData.name} onChange={handleChange} required className={`${inputCls} mt-1.5`} />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-neutral-900">Description *</label>
                    <textarea name="description" placeholder="Key features and benefits..." rows={4} value={formData.description} onChange={handleChange} required className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-xl text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition mt-1.5 resize-none" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-neutral-900">SKU *</label>
                      <input name="sku" placeholder="WMK-BLK-01" value={formData.sku} onChange={handleChange} required className={`${inputCls} mt-1.5`} />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-neutral-900">Category *</label>
                      <input name="category" placeholder="Accessories" value={formData.category} onChange={handleChange} required className={`${inputCls} mt-1.5`} />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-neutral-900">Price *</label>
                      <div className="relative mt-1.5">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-medium">₹</span>
                        <input type="number" name="price" placeholder="0.00" value={formData.price} onChange={handleChange} min="0" step="0.01" required className="w-full h-11 pl-8 pr-4 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5 transition" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-neutral-900">Stock *</label>
                      <input type="number" name="stock" placeholder="0" value={formData.stock} onChange={handleChange} min="0" required className={`${inputCls} mt-1.5`} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-neutral-100">
                <button type="button" onClick={() => navigate("/admin/products")} className="h-11 px-6 rounded-full border border-neutral-200 bg-white font-medium text-sm hover:bg-neutral-50 transition">Cancel</button>
                <button type="submit" disabled={loading} className="h-11 px-8 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black disabled:opacity-60 inline-flex items-center gap-2 transition shadow-lg">
                  {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating…</> : <><Sparkles className="w-4 h-4" /> Create Product</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
