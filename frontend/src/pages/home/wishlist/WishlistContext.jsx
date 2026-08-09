import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

import API from "../../../api/axios.js";

const WishlistContext = createContext(null);

/**
 * Provides wishlist state and operations to descendant components.
 * @param {React.ReactNode} children - Components that can access the wishlist context.
 * @return {JSX.Element} The wishlist context provider.
 */
export function WishlistProvider({ children }) {
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loaded, setLoaded] = useState(false);

  // ==========================================
  // FETCH WISHLIST
  // ==========================================
  const fetchWishlist = useCallback(async () => {
    const token = localStorage.getItem("token");

    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      user = null;
    }

    const isAdmin = user?.role === "admin";

    if (!token || isAdmin) {
      setWishlistIds(new Set());
      setLoaded(true);
      return;
    }

    try {
      setLoaded(false);

      const response = await API.get("/wishlist");

      const products = response.data?.wishlist || [];

      const ids = new Set(
        products
          .map((product) => {
            if (!product) return null;

            if (typeof product === "string") {
              return String(product);
            }

            return product._id ? String(product._id) : null;
          })
          .filter(Boolean)
      );

      setWishlistIds(ids);
    } catch (error) {
      setWishlistIds(new Set());
    } finally {
      setLoaded(true);
    }
  }, []);

  // ==========================================
  // INITIAL FETCH
  // ==========================================
  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  // ==========================================
  // CHECK WISHLIST
  // ==========================================
  const isWishlisted = useCallback(
    (productId) => {
      if (!productId) return false;
      return wishlistIds.has(String(productId));
    },
    [wishlistIds]
  );

  // ==========================================
  // TOGGLE WISHLIST
  // ==========================================
  const toggleWishlist = useCallback(async (productId) => {
    if (!productId) {
      throw new Error("Product ID is missing");
    }

    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please login first");
    }

    try {
      const response = await API.put(`/wishlist/${productId}`);

      const isWishlistedNow = response.data?.isWishlisted === true;

      setWishlistIds((previous) => {
        const next = new Set(previous);
        if (isWishlistedNow) {
          next.add(String(productId));
        } else {
          next.delete(String(productId));
        }
        return next;
      });

      return isWishlistedNow;
    } catch (error) {
      throw error;
    }
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        loaded,
        isWishlisted,
        toggleWishlist,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

/**
 * Access the wishlist context.
 * @returns {Object} The wishlist state and operations.
 * @throws {Error} If called outside a `WishlistProvider`.
 */
export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
