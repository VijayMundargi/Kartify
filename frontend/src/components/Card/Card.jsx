import React from "react";
import { useNavigate } from "react-router-dom";

/**
 * Displays a product card with image, pricing, stock status, and role-based actions.
 * @param {Object} product - The product to display.
 * @return {JSX.Element} The rendered card.
 */
function Card({ product }) {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = user?.role === "admin";

  return (
    <div className="card bg-base-100 shadow-lg hover:shadow-2xl transition-all duration-300">

      {/* Product Image */}
      <figure className="h-64 overflow-hidden">
        <img
          src={
            product.images?.[0]?.url ||
            "https://via.placeholder.com/300x300?text=No+Image"
          }
          alt={product.name}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
        />
      </figure>

      {/* Product Details */}
      <div className="card-body">

        {/* Product Name */}
        <h2 className="card-title text-lg font-bold">
          {product.name}
        </h2>

        {/* Description */}
        <p className="text-gray-500 line-clamp-2">
          {product.description}
        </p>

        {/* Price & Stock */}
        <div className="flex justify-between items-center mt-3">

          <span className="text-2xl font-bold text-primary">
            ₹{product.price}
          </span>

          <span
            className={`badge text-white ${
              product.stock > 6
                ? "badge-success"
                : product.stock >= 4
                ? "badge-warning"
                : product.stock > 0
                ? "badge-error"
                : "badge-neutral"
            }`}
          >
            {product.stock > 6
              ? `In Stock (${product.stock})`
              : product.stock >= 4
              ? `Low Stock (${product.stock})`
              : product.stock > 0
              ? `Only ${product.stock} Left`
              : "Out of Stock"}
          </span>

        </div>

        {/* Buttons */}
        <div className="card-actions justify-between mt-5">

          {isAdmin ? (
            <>
              <button
                className="btn btn-warning flex-1"
                onClick={() =>
                  navigate(`/admin/products/edit/${product._id}`)
                }
              >
                 Edit
              </button>

              <button
                className="btn btn-error flex-1"
                onClick={() =>
                  navigate(`/admin/products/delete/${product._id}`)
                }
              >
                 Delete
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-primary flex-1"
                disabled={product.stock === 0}
              >
                {product.stock === 0
                  ? "Out of Stock"
                  : "Add to Cart"}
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