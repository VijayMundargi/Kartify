import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
 import { ToastContainer, toast } from 'react-toastify';

/**
 * Renders the product edit page and submits product updates.
 */
function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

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
      alert("Failed to load product.");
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

  const handleImage = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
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

      await API.put(
        `/product/admin/product/${id}`,
        updatedProduct,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      alert("Product Updated Successfully");

      navigate("/admin/products");
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
          "Failed to update product."
      );
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="pt-24 text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p>Loading Product...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <div className="max-w-4xl mx-auto pt-24 pb-10 px-5">

        <div className="card bg-base-100 shadow-xl">

          <div className="card-body">

            <h2 className="text-3xl font-bold mb-5">
              Edit Product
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
                  value={formData.name}
                  onChange={handleChange}
                  className="input input-bordered w-full"
                  required
                />
              </div>

              <div>
                <label className="font-semibold">
                  Description
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="textarea textarea-bordered w-full"
                  rows={4}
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
                    value={formData.sku}
                    onChange={handleChange}
                    className="input input-bordered w-full"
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
                    value={formData.category}
                    onChange={handleChange}
                    className="input input-bordered w-full"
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
                    value={formData.price}
                    onChange={handleChange}
                    className="input input-bordered w-full"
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
                    value={formData.stock}
                    onChange={handleChange}
                    className="input input-bordered w-full"
                    required
                  />
                </div>

              </div>

              <div>

                <label className="font-semibold">
                  Current Image
                </label>

                <img
                  src={preview}
                  alt="Preview"
                  className="w-56 rounded-lg border mt-3 mb-4"
                />

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImage}
                  className="file-input file-input-bordered w-full"
                />

              </div>

              <div className="flex gap-4">

                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                >
                  Update Product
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

export default EditProduct;