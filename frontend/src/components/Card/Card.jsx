import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../api/axios"; // Change path if needed

function Card({ product }) {
  const navigate = useNavigate();

  const [imgLoaded, setImgLoaded] = useState(false);
  const [adding, setAdding] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  const isAdmin = user?.role === "admin";

  const stockStatus =
    product.stock > 6
      ? {
          label: `In Stock (${product.stock})`,
          className: "bg-emerald-50 text-emerald-700",
        }
      : product.stock >= 4
      ? {
          label: `Low Stock (${product.stock})`,
          className: "bg-amber-50 text-amber-700",
        }
      : product.stock > 0
      ? {
          label: `Only ${product.stock} Left`,
          className: "bg-red-50 text-red-700",
        }
      : {
          label: "Out of Stock",
          className: "bg-neutral-100 text-neutral-500",
        };

  const handleDelete = (e) => {
    e.stopPropagation();

    if (window.confirm(`Delete "${product.name}"?`)) {
      navigate(`/admin/products/delete/${product._id}`);
    }
  };

  const handleAddToCart = async () => {
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    try {
      setAdding(true);

      const { data } = await API.post("/cart/add", {
        productId: product._id,
        quantity: 1,
      });

      toast.success(data.message || "Added to Cart");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to add to cart"
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:border-neutral-300 hover:shadow-lg transition duration-300">

      {/* Image */}

      <div className="relative aspect-square bg-neutral-100 overflow-hidden">

        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-neutral-200" />
        )}

        <img
          src={product.images?.[0]?.url || "/placeholder.png"}
          alt={product.name}
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover transition duration-500 group-hover:scale-105 ${
            imgLoaded ? "opacity-100" : "opacity-0"
          }`}
        />

        <span
          className={`absolute top-3 left-3 text-xs font-medium px-3 py-1 rounded-full ${stockStatus.className}`}
        >
          {stockStatus.label}
        </span>

      </div>

      {/* Details */}

      <div className="p-4">

        <h2 className="font-semibold text-lg text-neutral-900 truncate">
          {product.name}
        </h2>

        <p className="text-sm text-neutral-500 mt-2 line-clamp-2 min-h-[40px]">
          {product.description}
        </p>

        <h3 className="mt-3 text-2xl font-bold text-neutral-900">
          ₹{product.price}
        </h3>

        <div className="flex gap-2 mt-5">

          {isAdmin ? (
            <>
              <button
                className="flex-1 btn btn-warning"
                onClick={() =>
                  navigate(`/admin/products/edit/${product._id}`)
                }
              >
                Edit
              </button>

              <button
                className="flex-1 btn btn-error"
                onClick={handleDelete}
              >
                Delete
              </button>
            </>
          ) : (
            <>
              <button
                className="flex-1 btn btn-neutral"
                disabled={product.stock === 0 || adding}
                onClick={handleAddToCart}
              >
                {adding ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : product.stock === 0 ? (
                  "Out of Stock"
                ) : (
                  "Add to Cart"
                )}
              </button>

              <button
                className="btn btn-outline"
                onClick={() =>
                  navigate(`/product/${product._id}`)
                }
              >
                View
              </button>
            </>
          )}

        </div>

      </div>

    </div>
  );
}

export default Card;