import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../api/axios.js";
import { useWishlist } from "../pages/home/wishlist/WishlistContext.jsx";

const STOCK = { LOW: 4, HEALTHY: 6 };

function getStockMeta(stock = 0) {
  if (stock === 0) return { label: "Out of Stock", dot: "bg-gray-400", text: "text-gray-500", border: "border-gray-200 bg-gray-50" };
  if (stock > STOCK.HEALTHY) return { label: `In Stock • ${stock} units`, dot: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-200 bg-emerald-50" };
  if (stock >= STOCK.LOW) return { label: `Low Stock • ${stock}`, dot: "bg-amber-500", text: "text-amber-700", border: "border-amber-200 bg-amber-50" };
  return { label: `Only ${stock} left`, dot: "bg-red-500", text: "text-red-700", border: "border-red-200 bg-red-50" };
}

export default function Card({ product }) {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const token = localStorage.getItem("token");
  let user = null;
  try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch { user = null; }
  const isAdmin = user?.role === "admin";
  const productId = product?._id;
  const isOutOfStock = (product?.stock ?? 0) === 0;

  const stock = useMemo(() => getStockMeta(product?.stock ?? 0), [product?.stock]);
  const wishlisted = isWishlisted(productId);

  const handleWishlist = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!token) { toast.error("Please sign in to save items"); navigate("/login"); return; }
    if (!productId || wishlistLoading) return;
    try {
      setWishlistLoading(true);
      const { data } = await API.put(`/wishlist/${productId}`);
      const newState = data?.isWishlisted ?? !wishlisted;
      // keep local context in sync
      if (newState !== wishlisted) await toggleWishlist(productId);
      toast.success(newState ? "Saved to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update wishlist");
    } finally { setWishlistLoading(false); }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!token) { toast.error("Please sign in"); navigate("/login"); return; }
    try {
      setAdding(true);
      const { data } = await API.post("/cart/add", { productId, quantity: 1 });
      toast.success(data?.message || "Added to cart");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to add to cart");
    } finally { setAdding(false); }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-sm">
      <div className="relative aspect-[4/3] bg-gray-50">
        {!imgLoaded && <div className="absolute inset-0 animate-pulse bg-gray-100" />}
        <img
          src={product?.images?.[0]?.url || "/placeholder.png"}
          alt={product?.name || "Product"}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          className={`h-full w-full object-cover transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
        />
        {/* Top bar: stock + wishlist */}
        <div className="absolute left-0 top-0 flex w-full items-center justify-between p-2.5">
          <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${stock.border} ${stock.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${stock.dot}`} />
            {stock.label}
          </span>
          {!isAdmin && (
            <button
              type="button"
              onClick={handleWishlist}
              disabled={wishlistLoading}
              aria-label={wishlisted ? "Remove from wishlist" : "Save"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white shadow-sm hover:bg-gray-50 disabled:opacity-50"
            >
              {wishlistLoading ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
              ) : (
                <Heart className={`h-4 w-4 ${wishlisted ? "fill-gray-900 text-gray-900" : "text-gray-500"}`} />
              )}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-[14px] font-semibold text-gray-900">{product?.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-[36px] text-[13px] leading-5 text-gray-500">{product?.description}</p>

        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-[16px] font-semibold tracking-tight text-gray-900">₹{Number(product?.price || 0).toLocaleString("en-IN")}</span>
          <span className="text-[11px] text-gray-500">{product?.category}</span>
        </div>

        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isOutOfStock || adding}
            className="inline-flex h-9 items-center justify-center rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black disabled:bg-gray-200 disabled:text-gray-500"
          >
            {adding ? "Adding..." : isOutOfStock ? "Out of Stock" : "Add to Cart"}
          </button>
          <button
            type="button"
            onClick={() => navigate(`/product/${productId}`)}
            className="inline-flex h-9 items-center justify-center rounded-md border border-gray-200 bg-white px-3 text-sm font-medium hover:bg-gray-50"
          >
            View
          </button>
        </div>
      </div>
    </article>
  );
}
