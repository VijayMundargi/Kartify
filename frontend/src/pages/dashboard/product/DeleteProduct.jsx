import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
 import { ToastContainer, toast } from 'react-toastify';
/**
 * Displays a product's details and lets an admin delete it.
 * @return {JSX.Element} The delete product page.
 */
function DeleteProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchProduct();
  }, []);

  const fetchProduct = async () => {
    try {
      const { data } = await API.get(`/product/product/${id}`);
      setProduct(data.product);
    } catch (error) {
      console.error(error);
      toast("Failed to load product.");
      navigate("/admin/products");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmDelete) return;

    try {
      setDeleting(true);

      await API.delete(`/product/admin/product/${id}`);

      toast("Product deleted successfully.");

      navigate("/admin/products");
    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
          "Failed to delete product."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="pt-24 text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-3">Loading...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <div className="max-w-xl mx-auto pt-24 px-5">

        <div className="card bg-base-100 shadow-xl">

          <figure className="p-6">
            <img
              src={
                product.images?.[0]?.url ||
                "https://via.placeholder.com/300"
              }
              alt={product.name}
              className="rounded-xl h-64 object-cover"
            />
          </figure>

          <div className="card-body">

            <h2 className="card-title text-2xl">
              {product.name}
            </h2>

            <p>{product.description}</p>

            <div className="mt-3">

              <p>
                <strong>SKU:</strong> {product.sku}
              </p>

              <p>
                <strong>Category:</strong> {product.category}
              </p>

              <p>
                <strong>Price:</strong> ₹{product.price}
              </p>

              <p>
                <strong>Stock:</strong> {product.stock}
              </p>

            </div>

            <div className="alert alert-warning mt-5">
              <span>
                ⚠ This action cannot be undone.
              </span>
            </div>

            <div className="card-actions justify-end mt-6">

              <button
                className="btn btn-outline"
                onClick={() => navigate("/admin/products")}
              >
                Cancel
              </button>

              <button
                className="btn btn-error"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete Product"}
              </button>

            </div>

          </div>

        </div>

      </div>
    </>
  );
}

export default DeleteProduct;