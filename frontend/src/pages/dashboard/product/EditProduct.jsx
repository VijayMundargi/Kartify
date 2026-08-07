import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { toast } from "react-toastify";

function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
  const [preview, setPreview] = useState("");

  useEffect(() => {
    fetchProduct();
  }, []);

  const fetchProduct = async () => {
    try {
      const { data } = await API.get(`/product/product/${id}`);
      const product = data.product;

      setFormData({
        name: product.name,
        description: product.description,
        sku: product.sku,
        category: product.category,
        price: product.price,
        stock: product.stock,
      });

      setPreview(product.images?.[0]?.url || "");
    } catch (error) {
      console.error(error);
      toast.error("Failed to load product.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const setImageFile = (file) => {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleImage = (e) => {
    setImageFile(e.target.files[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    setImageFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const updatedProduct = new FormData();

      updatedProduct.append("name", formData.name);
      updatedProduct.append("description", formData.description);
      updatedProduct.append("sku", formData.sku);
      updatedProduct.append("category", formData.category);
      updatedProduct.append("price", formData.price);
      updatedProduct.append("stock", formData.stock);

      if (image) {
        updatedProduct.append("image", image);
      }

      await API.put(`/product/admin/product/${id}`, updatedProduct, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Product updated successfully.");
      navigate("/admin/products");
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message || "Failed to update product."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-base-200">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="text-base-content/60 text-sm tracking-wide">
            Loading product…
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-base-200/60 pt-24 pb-16 px-5">
        <div className="max-w-3xl mx-auto">

          {/* Back link */}
          <button
            onClick={() => navigate("/admin/products")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-base-content/60 hover:text-base-content transition-colors mb-6"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                clipRule="evenodd"
              />
            </svg>
            Back to Products
          </button>

          {/* Header */}
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 text-info text-xs font-semibold uppercase tracking-wider bg-info/10 px-2.5 py-1 rounded-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3.5 w-3.5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793z" />
                <path d="M11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
              Editing Product
            </span>
            <h1 className="text-2xl font-bold mt-3 text-base-content">
              {formData.name}
            </h1>
            <p className="text-base-content/60 text-sm mt-1">
              Update the details below. Fields marked with * are required.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="flex flex-col lg:flex-row gap-6">

              {/* Left: image */}
              <div className="lg:w-72 shrink-0">
                <div className="card bg-base-100 border border-base-300 shadow-sm">
                  <div className="card-body p-5">
                    <label className="font-semibold text-sm mb-3 block">
                      Product Image
                    </label>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={handleDrop}
                      className={`relative rounded-xl border-2 border-dashed transition-colors overflow-hidden ${
                        dragActive ? "border-primary bg-primary/5" : "border-base-300"
                      }`}
                    >
                      {preview ? (
                        <img
                          src={preview}
                          alt="Preview"
                          className="w-full aspect-square object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-center gap-2 py-10">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-8 w-8 text-base-content/30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3 16.5V19a2 2 0 002 2h14a2 2 0 002-2v-2.5M7 9l5-5 5 5M12 4v13"
                            />
                          </svg>
                          <p className="text-sm font-medium text-base-content/70">
                            No image yet
                          </p>
                        </div>
                      )}

                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImage}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        title=""
                      />
                    </div>

                    <p className="text-xs text-base-content/40 mt-2">
                      Drag & drop or click the image to replace it.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: fields */}
              <div className="flex-1">
                <div className="card bg-base-100 border border-base-300 shadow-sm">
                  <div className="card-body p-5 space-y-5">

                    <div>
                      <label className="font-semibold text-sm">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        className="input input-bordered w-full mt-1.5"
                        value={formData.name}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-sm">
                        Description *
                      </label>
                      <textarea
                        name="description"
                        className="textarea textarea-bordered w-full mt-1.5"
                        rows={4}
                        value={formData.description}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="font-semibold text-sm">
                          SKU *
                        </label>
                        <input
                          type="text"
                          name="sku"
                          className="input input-bordered w-full mt-1.5"
                          value={formData.sku}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-sm">
                          Category *
                        </label>
                        <input
                          type="text"
                          name="category"
                          className="input input-bordered w-full mt-1.5"
                          value={formData.category}
                          onChange={handleChange}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="font-semibold text-sm">
                          Price *
                        </label>
                        <label className="input input-bordered w-full mt-1.5 flex items-center gap-1">
                          <span className="text-base-content/50">₹</span>
                          <input
                            type="number"
                            name="price"
                            className="grow"
                            value={formData.price}
                            onChange={handleChange}
                            min="0"
                            step="0.01"
                            required
                          />
                        </label>
                      </div>

                      <div>
                        <label className="font-semibold text-sm">
                          Stock *
                        </label>
                        <input
                          type="number"
                          name="stock"
                          className="input input-bordered w-full mt-1.5"
                          value={formData.stock}
                          onChange={handleChange}
                          min="0"
                          required
                        />
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate("/admin/products")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary min-w-36"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Saving…
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default EditProduct;