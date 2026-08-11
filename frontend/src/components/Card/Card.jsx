import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BadgeCheck,
  Heart,
  Loader2,
  ShoppingBag,
  Star,
} from "lucide-react";
import toast from "react-hot-toast";

import API from "../../api/axios.js";
import { useWishlist } from "../pages/home/wishlist/WishlistContext.jsx";

const STOCK = {
  LOW: 4,
  HEALTHY: 6,
};

const PLACEHOLDER_IMAGE = "/placeholder.png";

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const getProductPrice = (product) => {
  const regularPrice = Number(product?.price || 0);
  const discountPrice = Number(product?.discountPrice || 0);
  const hasDiscount = discountPrice > 0 && discountPrice < regularPrice;

  return {
    currentPrice: hasDiscount ? discountPrice : regularPrice,
    regularPrice,
    hasDiscount,
    discountPercent: hasDiscount
      ? Math.round(((regularPrice - discountPrice) / regularPrice) * 100)
      : 0,
  };
};

function getStockMeta(stockValue = 0) {
  const stock = Number(stockValue || 0);

  if (stock <= 0) {
    return {
      label: "Out of stock",
      dot: "bg-slate-500",
      classes: "border-slate-200 bg-white/95 text-slate-600",
    };
  }

  if (stock > STOCK.HEALTHY) {
    return {
      label: `${stock} in stock`,
      dot: "bg-emerald-500",
      classes: "border-emerald-200 bg-emerald-50/95 text-emerald-700",
    };
  }

  if (stock >= STOCK.LOW) {
    return {
      label: `Low stock • ${stock}`,
      dot: "bg-amber-500",
      classes: "border-amber-200 bg-amber-50/95 text-amber-700",
    };
  }

  return {
    label: `Only ${stock} left`,
    dot: "bg-red-500",
    classes: "border-red-200 bg-red-50/95 text-red-700",
  };
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function Spinner({ dark = false }) {
  return (
    <Loader2
      className={`h-4 w-4 animate-spin ${
        dark ? "text-slate-900" : "text-white"
      }`}
      aria-hidden="true"
    />
  );
}

export default function Card({ product }) {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const token = localStorage.getItem("token");
  const user = getStoredUser();
  const isAdmin = user?.role === "admin";
  const productId = product?._id;
  const stockCount = Number(product?.stock || 0);
  const isOutOfStock = stockCount <= 0;
  const wishlisted = isWishlisted(productId);

  const stock = useMemo(
    () => getStockMeta(stockCount),
    [stockCount],
  );
  const pricing = useMemo(() => getProductPrice(product), [product]);

  if (!product || !productId) return null;

  const openProduct = () => navigate(`/product/${productId}`);

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!token) {
      toast.error("Please sign in to manage your wishlist.");
      navigate("/login");
      return;
    }

    if (wishlistLoading) return;

    try {
      setWishlistLoading(true);

      // WishlistContext owns the API call and local state update.
      // Calling API.put here as well would toggle the product twice.
      const nextState = await toggleWishlist(productId);
      toast.success(
        nextState ? "Saved to wishlist" : "Removed from wishlist",
      );
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update your wishlist.",
      );
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleAddToCart = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!token) {
      toast.error("Please sign in to add products to your cart.");
      navigate("/login");
      return;
    }

    if (isOutOfStock || adding) return;

    try {
      setAdding(true);
      const { data } = await API.post("/cart/add", {
        productId,
        quantity: 1,
      });
      window.dispatchEvent(new Event("cart-updated"));
      toast.success(data?.message || "Added to cart.");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to add the product to cart.",
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-900/10">

      <div
        onClick={openProduct}
        className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-slate-50"
      >
        {!imageLoaded && !imageFailed && (
          <div className="absolute inset-0 animate-pulse bg-slate-100" />
        )}

        <img
          src={
            imageFailed
              ? PLACEHOLDER_IMAGE
              : product.images?.[0]?.url || PLACEHOLDER_IMAGE
          }
          alt={product.name || "Product"}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
          onError={() => {
            setImageFailed(true);
            setImageLoaded(true);
          }}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.06] ${
            imageLoaded ? "opacity-100" : "opacity-0"
          }`}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />

        <div className="absolute left-3 top-3 flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold shadow-sm backdrop-blur ${stock.classes}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${stock.dot}`} />
            {stock.label}
          </span>

          {pricing.hasDiscount && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 shadow-sm backdrop-blur">
              {pricing.discountPercent}% off
            </span>
          )}
        </div>

        {!isAdmin && (
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistLoading}
            aria-label={
              wishlisted ? "Remove from wishlist" : "Save to wishlist"
            }
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl border border-white/60 bg-white/95 text-slate-500 shadow-lg backdrop-blur transition hover:bg-red-50 hover:text-red-500 focus:outline-none focus:ring-4 focus:ring-white/40 disabled:opacity-50"
          >
            {wishlistLoading ? (
              <Spinner dark />
            ) : (
              <Heart
                className={`h-4 w-4 ${
                  wishlisted
                    ? "fill-red-500 text-red-500"
                    : "text-slate-500"
                }`}
              />
            )}
          </button>
        )}

        <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white/95 text-xs font-semibold text-slate-900 shadow-lg backdrop-blur">
            View product details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {product.category || "General"}
          </p>
          {product.verified && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-emerald-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={openProduct}
          className="mt-1.5 line-clamp-1 text-left text-sm font-semibold text-slate-950 transition hover:text-indigo-700"
        >
          {product.name}
        </button>
        <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
          {product.description || "Business-ready product from Kartify."}
        </p>

        <div className="mt-3 flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-semibold text-slate-700">
            {Number(product.rating || 0).toFixed(1)}
          </span>
          <span className="text-[11px] text-slate-400">
            ({Number(product.count || 0)})
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-lg font-semibold tracking-tight text-slate-950">
                  {formatPrice(pricing.currentPrice)}
                </span>
                {pricing.hasDiscount && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatPrice(pricing.regularPrice)}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] text-slate-400">
                GST invoice available
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-[1fr_auto] gap-2 border-t border-slate-100 pt-4">
            {isAdmin ? (
              <button
                type="button"
                onClick={openProduct}
                className="col-span-2 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                View product
                <ArrowUpRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || adding}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {adding ? <Spinner /> : <ShoppingBag className="h-4 w-4" />}
                  {adding
                    ? "Adding"
                    : isOutOfStock
                      ? "Out of stock"
                      : "Add to cart"}
                </button>
                <button
                  type="button"
                  onClick={openProduct}
                  className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-950"
                  aria-label={`View ${product.name}`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
