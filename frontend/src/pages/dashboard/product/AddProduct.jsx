import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
 import { ToastContainer, toast } from 'react-toastify';

/**
 * Render the admin form for creating a new product.
 * @returns {JSX.Element} The product creation form.
 */
function AddProduct() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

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

  const handleImage = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const productData = new FormData();

      productData.append("name", formData.name);
      productData.append("description", formData.description);
      productData.append("sku", formData.sku);
      productData.append("category", formData.category);
      productData.append("price", formData.price);
      productData.append("stock", formData.stock);

      if (image) {
        productData.append("image", image);
      }

      await API.post(
        "/product/admin/createProduct",
        productData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      toast("Product Created Successfully!");

      navigate("/admin/products");

    } catch (error) {
      console.error(error);

      toast(
        error.response?.data?.message ||
        "Failed to create product."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <div className="max-w-4xl mx-auto pt-24 pb-10 px-5">

        <div className="card bg-base-100 shadow-xl">

          <div className="card-body">

            <h2 className="text-3xl font-bold mb-6">
              Add New Product
            </h2>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              <div>
                <label className="font-semibold">
                  Product Name
                </label>

                <input
                  type="text"
                  name="name"
                  className="input input-bordered w-full"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label className="font-semibold">
                  Description
                </label>

                <textarea
                  name="description"
                  className="textarea textarea-bordered w-full"
                  rows={4}
                  value={formData.description}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="grid md:grid-cols-2 gap-5">

                <div>
                  <label className="font-semibold">
                    SKU
                  </label>

                  <input
                    type="text"
                    name="sku"
                    className="input input-bordered w-full"
                    value={formData.sku}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold">
                    Category
                  </label>

                  <input
                    type="text"
                    name="category"
                    className="input input-bordered w-full"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <div className="grid md:grid-cols-2 gap-5">

                <div>
                  <label className="font-semibold">
                    Price
                  </label>

                  <input
                    type="number"
                    name="price"
                    className="input input-bordered w-full"
                    value={formData.price}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold">
                    Stock
                  </label>

                  <input
                    type="number"
                    name="stock"
                    className="input input-bordered w-full"
                    value={formData.stock}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <div>

                <label className="font-semibold">
                  Product Image
                </label>

                {preview && (
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-56 rounded-lg border my-4"
                  />
                )}

                <input
                  type="file"
                  accept="image/*"
                  className="file-input file-input-bordered w-full"
                  onChange={handleImage}
                  required
                />

              </div>

              <div className="flex gap-4">

                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={loading}
                >
                  {loading ? "Creating..." : "Create Product"}
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => navigate("/admin/products")}
                >
                  Cancel
                </button>

              </div>

            </form>

          </div>

        </div>

      </div>
    </>
  );
}

export default AddProduct;