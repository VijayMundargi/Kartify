import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { useWishlist } from "./WishlistContext"; /**
 * Displays and manages the authenticated user's wishlist.
 */

function Wishlist() {
  const navigate = useNavigate();
  const { toggleWishlist } = useWishlist(); // FIX: was never imported

  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [addingId, setAddingId] = useState(null);

  // Fetch wishlist
  const fetchWishlist = async () => {
    try {
      setLoading(true);

      const { data } = await API.get("/wishlist");

      console.log("Wishlist response:", data);

      setWishlist(data?.wishlist || []);
    } catch (error) {
      console.error("Wishlist fetch error:", error);

      if (error.response?.status === 401) {
        toast.error("Please login to view your wishlist");
        navigate("/login");
        return;
      }

      toast.error(
        error.response?.data?.message || "Failed to load wishlist"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  // Remove from wishlist
  const removeWishlist = async (productId) => {
    try {
      setRemovingId(productId);
      await toggleWishlist(productId);
      setWishlist((current) => current.filter((p) => p._id !== productId));
      toast.success("Removed from wishlist");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to remove wishlist item"
      );
    } finally {
      setRemovingId(null);
    }
  };

  // Add wishlist product to cart
  const addToCart = async (product) => {
    try {
      setAddingId(product._id);

      const { data } = await API.post("/cart/add", {
        productId: product._id,
        quantity: 1,
      });

      toast.success(data?.message || "Added to cart");
    } catch (error) {
      console.error("Add to cart error:", error);

      toast.error(
        error.response?.data?.message || "Failed to add product to cart"
      );
    } finally {
      setAddingId(null);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />

        <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 w-48 bg-neutral-200 rounded mb-8" />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="bg-white rounded-2xl border border-neutral-200 overflow-hidden"
                  >
                    <div className="h-52 bg-neutral-200" />

                    <div className="p-4 space-y-3">
                      <div className="h-5 bg-neutral-200 rounded w-3/4" />
                      <div className="h-5 bg-neutral-200 rounded w-1/3" />
                      <div className="h-10 bg-neutral-200 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900">
                My Wishlist ❤️
              </h1>

              <p className="text-sm text-neutral-500 mt-1">
                {wishlist.length}{" "}
                {wishlist.length === 1 ? "item" : "items"}
              </p>
            </div>
          </div>

          {/* Empty Wishlist */}
          {wishlist.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl py-20 px-5 text-center">
              <div className="text-5xl mb-4">♡</div>

              <h2 className="text-lg font-semibold text-neutral-900">
                Your wishlist is empty
              </h2>

              <p className="text-sm text-neutral-500 mt-2">
                Save products you love and find them here later.
              </p>

              <button
                onClick={() => navigate("/shop")}
                className="mt-6 bg-neutral-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-neutral-800 transition"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            /* Wishlist Products */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {wishlist.map((product) => (
                <div
                  key={product._id}
                  className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-sm hover:shadow-md transition"
                >
                  {/* Product Image */}
                  <div
                    className="relative h-52 bg-neutral-100 cursor-pointer"
                    onClick={() => navigate(`/product/${product._id}`)}
                  >
                    <img
                      src={product.images?.[0]?.url || "/placeholder.png"}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />

                    {/* Wishlist icon */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeWishlist(product._id);
                      }}
                      disabled={removingId === product._id}
                      className="absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white disabled:opacity-50 shadow-sm"
                    >
                      {removingId === product._id ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="h-5 w-5 text-red-500"
                        >
                          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Product Details */}
                  <div className="p-4">
                    <h2 className="font-semibold text-neutral-900 truncate">
                      {product.name}
                    </h2>

                    <p className="text-lg font-bold text-neutral-900 mt-2">
                      ₹{product.price?.toLocaleString("en-IN")}
                    </p>

                    {/* Actions */}
                    <div className="flex gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => removeWishlist(product._id)}
                        disabled={removingId === product._id}
                        className="flex-1 border border-red-200 text-red-600 rounded-lg py-2 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
                      >
                        {removingId === product._id
                          ? "Removing..."
                          : "Remove"}
                      </button>

                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        disabled={addingId === product._id}
                        className="flex-1 bg-neutral-900 text-white rounded-lg py-2 text-sm font-medium hover:bg-neutral-800 disabled:opacity-50"
                      >
                        {addingId === product._id
                          ? "Adding..."
                          : "Add to Cart"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Wishlist;
