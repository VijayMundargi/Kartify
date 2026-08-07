import React, { useEffect, useState } from "react";
import Navbar from "../../../components/navbar/Navbar";
import API from "../../../api/axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data } = await API.get("/product/product");
        setProducts(data.product || []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load products");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handleAddToCart = async (productId) => {
    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    try {
      setAddingId(productId);

      const { data } = await API.post("/cart/add", {
        productId,
        quantity: 1,
      });

      toast.success(data.message || "Added to Cart");
    } catch (error) {
      console.error(error);

      toast.error(
        error.response?.data?.message || "Failed to add to cart"
      );
    } finally {
      setAddingId(null);
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-neutral-100 pt-24 pb-12">
        <div className="max-w-7xl mx-auto px-6">

          {/* Heading */}
          <div className="mb-10">
            <h1 className="text-4xl font-bold text-neutral-900">
              Shop
            </h1>

            <p className="mt-2 text-neutral-500">
              Discover quality products curated just for you.
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center mt-20">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center text-neutral-500 text-lg">
              No Products Found
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">

              {products.map((product) => (
                <div
                  key={product._id}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition duration-300 overflow-hidden border border-neutral-200"
                >
                  <img
                    src={
                      product.images?.[0]?.url ||
                      "https://via.placeholder.com/500x350?text=No+Image"
                    }
                    alt={product.name}
                    className="w-full h-64 object-cover"
                  />

                  <div className="p-5">

                    <h2 className="text-xl font-semibold text-neutral-900">
                      {product.name}
                    </h2>

                    <p className="text-sm text-neutral-500 mt-2 line-clamp-2">
                      {product.description}
                    </p>

                    <div className="flex justify-between items-center mt-5">

                      <div>
                        <p className="text-2xl font-bold text-neutral-900">
                          ₹{product.price}
                        </p>

                        <span
                          className={`text-sm ${
                            product.stock > 0
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {product.stock > 0
                            ? `${product.stock} in stock`
                            : "Out of Stock"}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAddToCart(product._id)}
                        disabled={
                          product.stock === 0 ||
                          addingId === product._id
                        }
                        className={`px-5 py-2 rounded-lg font-medium transition ${
                          product.stock > 0
                            ? "bg-neutral-900 hover:bg-neutral-700 text-white"
                            : "bg-neutral-300 cursor-not-allowed text-neutral-500"
                        }`}
                      >
                        {addingId === product._id ? (
                          <span className="loading loading-spinner loading-xs"></span>
                        ) : product.stock > 0 ? (
                          "Add to Cart"
                        ) : (
                          "Sold Out"
                        )}
                      </button>

                    </div>

                  </div>
                </div>
              ))}

            </div>
          )}
        </div>
      </main>
    </>
  );
};

export default Shop;