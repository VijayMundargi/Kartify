import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { toast } from "react-toastify";

function DeleteProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const modalRef = useRef(null);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    fetchProduct();
  }, []);

  const fetchProduct = async () => {
    try {
      const { data } = await API.get(`/product/product/${id}`);
      setProduct(data.product);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load product.");
      navigate("/admin/products");
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    setConfirmText("");
    modalRef.current?.showModal();
  };

  const closeModal = () => {
    modalRef.current?.close();
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);

      await API.delete(`/product/admin/product/${id}`);

      toast.success("Product deleted successfully.");
      navigate("/admin/products");
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message || "Failed to delete product."
      );
    } finally {
      setDeleting(false);
      closeModal();
    }
  };

  const isConfirmed = confirmText.trim().toLowerCase() === "delete";

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-base-200">
          <span className="loading loading-spinner loading-lg text-error"></span>
          <p className="text-base-content/60 text-sm tracking-wide">
            Loading product…
          </p>
        </div>
      </>
    );
  }

  if (!product) return null;

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-base-200/60 pt-24 pb-16 px-5">
        <div className="max-w-2xl mx-auto">

          {/* Breadcrumb / back */}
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
            <span className="inline-flex items-center gap-1.5 text-error text-xs font-semibold uppercase tracking-wider bg-error/10 px-2.5 py-1 rounded-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3.5 w-3.5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.72-1.36 3.486 0l6.28 11.184c.75 1.334-.213 2.987-1.744 2.987H3.72c-1.53 0-2.493-1.653-1.744-2.987L8.257 3.1zM10 8a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 8zm0 8a1 1 0 100-2 1 1 0 000 2z"
                  clipRule="evenodd"
                />
              </svg>
              Delete Product
            </span>
            <h1 className="text-2xl font-bold mt-3 text-base-content">
              Remove "{product.name}" from your catalog
            </h1>
            <p className="text-base-content/60 text-sm mt-1">
              Review the details below before permanently deleting this
              product.
            </p>
          </div>

          {/* Product summary card */}
          <div className="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row">
              <img
                src={
                  product.images?.[0]?.url ||
                  "https://via.placeholder.com/300"
                }
                alt={product.name}
                className="w-full sm:w-44 h-44 object-cover"
              />

              <div className="card-body p-5">
                <h2 className="font-semibold text-lg leading-tight">
                  {product.name}
                </h2>
                <p className="text-sm text-base-content/60 line-clamp-2">
                  {product.description}
                </p>

                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="badge badge-outline">
                    SKU: {product.sku}
                  </span>
                  <span className="badge badge-outline">
                    {product.category}
                  </span>
                  <span className="badge badge-outline">
                    Stock: {product.stock}
                  </span>
                </div>

                <p className="text-xl font-bold mt-3">₹{product.price}</p>
              </div>
            </div>
          </div>

          {/* Danger zone */}
          <div className="mt-6 rounded-xl border border-error/30 bg-error/5 p-5">
            <div className="flex gap-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-error shrink-0 mt-0.5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.72-1.36 3.486 0l6.28 11.184c.75 1.334-.213 2.987-1.744 2.987H3.72c-1.53 0-2.493-1.653-1.744-2.987L8.257 3.1zM10 8a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 8zm0 8a1 1 0 100-2 1 1 0 000 2z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <h3 className="font-semibold text-error text-sm">
                  This action cannot be undone
                </h3>
                <p className="text-sm text-base-content/70 mt-1">
                  Deleting this product removes it, its image, and its stock
                  record permanently. Any existing orders that reference it
                  will keep a historical copy of the details.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 mt-6">
            <button
              className="btn btn-ghost"
              onClick={() => navigate("/admin/products")}
            >
              Cancel
            </button>

            <button className="btn btn-error" onClick={openModal}>
              Delete Product
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation modal */}
      <dialog ref={modalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg text-error">Confirm deletion</h3>
          <p className="text-sm text-base-content/70 mt-2">
            Type <span className="font-mono font-semibold">delete</span> to
            confirm you want to permanently remove{" "}
            <span className="font-semibold">"{product.name}"</span>.
          </p>

          <input
            type="text"
            autoFocus
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type delete to confirm"
            className="input input-bordered w-full mt-4"
          />

          <div className="modal-action">
            <button className="btn btn-ghost" onClick={closeModal}>
              Cancel
            </button>
            <button
              className="btn btn-error"
              disabled={!isConfirmed || deleting}
              onClick={handleDelete}
            >
              {deleting ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Deleting…
                </>
              ) : (
                "Delete permanently"
              )}
            </button>
          </div>
        </div>

        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </>
  );
}

export default DeleteProduct;