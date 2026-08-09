import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import API from "../../api/axios.js";
import { useWishlist } from "../pages/home/wishlist/WishlistContext.jsx";

const STOCK = {
  LOW: 4,
  HEALTHY: 6,
};

/**
 * Determines the label and styling classes for a product's inventory status.
 * @param {number} stock - The available inventory count.
 * @returns {{label: string, className: string}} The status label and corresponding CSS classes.
 */
function getStockStatus(stock) {
  if (stock > STOCK.HEALTHY) {
    return {
      label: `In Stock (${stock})`,
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    };
  }

  if (stock >= STOCK.LOW) {
    return {
      label: `Low Stock (${stock})`,
      className: "bg-amber-50 text-amber-700 ring-amber-600/20",
    };
  }

  if (stock > 0) {
    return {
      label: `Only ${stock} Left`,
      className: "bg-red-50 text-red-700 ring-red-600/20",
    };
  }

  return {
    label: "Out of Stock",
    className: "bg-neutral-100 text-neutral-500 ring-neutral-500/20",
  };
}

/**
 * Renders a product card with inventory status, wishlist controls, pricing, and cart actions.
 * @param {{ product: Object }} props - The props containing the product to display.
 * @returns {JSX.Element} The rendered product card.
 */
function Card({ product }) {
  const navigate = useNavigate();

  // ONLY ONE useWishlist()
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [imgLoaded, setImgLoaded] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const token = localStorage.getItem("token");

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  const isAdmin = user?.role === "admin";
  const productId = product?._id;
  const isOutOfStock = product?.stock === 0;

  const stockStatus = useMemo(
    () => getStockStatus(product?.stock ?? 0),
    [product?.stock]
  );

  const wishlisted = isWishlisted(productId);

  // =====================================================
  // WISHLIST (logs removed, uses API directly to stay in sync with backend)
  // =====================================================
  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    if (!productId) {
      toast.error("Product ID missing");
      return;
    }

    if (wishlistLoading) return;

    try {
      setWishlistLoading(true);

      const response = await API.put(`/wishlist/${productId}`);

      const newState = response.data?.isWishlisted;

      // Keep context in sync if you prefer context-driven state, uncomment:
      // await toggleWishlist(productId);

      toast.success(newState ? "Added to wishlist" : "Removed from wishlist");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Wishlist request failed"
      );
    } finally {
      setWishlistLoading(false);
    }
  };

  // =====================================================
  // CART
  // =====================================================
  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    try {
      setAdding(true);
      const { data } = await API.post("/cart/add", {
        productId,
        quantity: 1,
      });
      toast.success(data?.message || "Added to cart");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to add to cart"
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      {/* IMAGE */}
      <div className="relative h-80 bg-neutral-100">
        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-neutral-200" />
        )}

        <img
          src={product?.images?.[0]?.url || "/placeholder.png"}
          alt={product?.name || "Product"}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
            imgLoaded ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* STOCK */}
        <span
          className={`absolute left-3 top-3 z-20 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${stockStatus.className}`}
        >
          {stockStatus.label}
        </span>

        {/* HEART BUTTON */}
        {!isAdmin && (
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistLoading}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className="absolute right-4 top-4 z-[9999] flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white shadow-lg hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {wishlistLoading ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              <span
                className={`text-2xl ${
                  wishlisted ? "text-red-500" : "text-neutral-600"
                }`}
              >
                {wishlisted ? "♥" : "♡"}
              </span>
            )}
          </button>
        )}
      </div>

      {/* DETAILS */}
      <div className="p-4">
        <h2 className="truncate text-lg font-semibold text-neutral-900">
          {product?.name}
        </h2>

        <p className="mt-2 line-clamp-2 text-sm text-neutral-500">
          {product?.description}
        </p>

        <p className="mt-3 text-2xl font-bold text-neutral-900">
          ₹{Number(product?.price || 0).toLocaleString("en-IN")}
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            className="btn btn-neutral flex-1"
            disabled={isOutOfStock || adding}
            onClick={handleAddToCart}
          >
            {adding ? "Adding..." : isOutOfStock ? "Out of Stock" : "Add to Cart"}
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate(`/product/${productId}`)}
          >
            View
          </button>
        </div>
      </div>
    </article>
  );
}

export default Card;
