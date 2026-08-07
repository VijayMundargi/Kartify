import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { toast } from "react-toastify";

function AddProduct() {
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

  const clearImage = () => {
    setImage(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!image) {
      toast.error("Please add a product image.");
      return;
    }

    try {
      setLoading(true);

      const productData = new FormData();

      productData.append("name", formData.name);
      productData.append("description", formData.description);
      productData.append("sku", formData.sku);
      productData.append("category", formData.category);
      productData.append("price", formData.price);
      productData.append("stock", formData.stock);
      productData.append("image", image);

      await API.post("/product/admin/createProduct", productData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Product created successfully!");
      navigate("/admin/products");
    } catch (error) {
      console.log(error);
      toast.error(
        error.response?.data?.message || "Failed to create product."
      );
    } finally {
      setLoading(false);
    }
  };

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
            <span className="inline-flex items-center gap-1.5 text-primary text-xs font-semibold uppercase tracking-wider bg-primary/10 px-2.5 py-1 rounded-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3.5 w-3.5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
              </svg>
              New Product
            </span>
            <h1 className="text-2xl font-bold mt-3 text-base-content">
              Add a product to your catalog
            </h1>
            <p className="text-base-content/60 text-sm mt-1">
              Fill in the details below. Fields marked with * are required.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="flex flex-col lg:flex-row gap-6">

              {/* Left: image */}
              <div className="lg:w-72 shrink-0">
                <div className="card bg-base-100 border border-base-300 shadow-sm">
                  <div className="card-body p-5">
                    <label className="font-semibold text-sm mb-3 block">
                      Product Image *
                    </label>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={handleDrop}
                      className={`relative rounded-xl border-2 border-dashed transition-colors ${
                        dragActive
                          ? "border-primary bg-primary/5"
                          : "border-base-300"
                      } ${preview ? "p-0 overflow-hidden" : "p-6"}`}
                    >
                      {preview ? (
                        <div className="relative group">
                          <img
                            src={preview}
                            alt="Preview"
                            className="w-full aspect-square object-cover"
                          />
                          <button
                            type="button"
                            onClick={clearImage}
                            className="btn btn-circle btn-sm btn-error absolute top-2 right-2 opacity-90"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center text-center gap-2 py-4">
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
                            Drag & drop or browse
                          </p>
                          <p className="text-xs text-base-content/40">
                            PNG or JPG, up to 5MB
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
                        placeholder="e.g. Wireless Mechanical Keyboard"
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
                        placeholder="Describe the product's key features and benefits"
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
                          placeholder="e.g. WMK-BLK-01"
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
                          placeholder="e.g. Accessories"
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
                            placeholder="0.00"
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
                          placeholder="0"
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
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Creating…
                  </>
                ) : (
                  "Create Product"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default AddProduct;