import React, { useEffect, useState } from "react";
import API from "../../api/axios.js";
import Card from "../../components/Card/Card.jsx";
import Navbar from "../../components/navbar/Navbar.jsx";

function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await API.get(`/product/product?search=${search}`, {
          signal: controller.signal,
        });
        setProducts(data.product || []);
      } catch (err) {
        if (err.name !== "CanceledError") {
          console.error(err);
          setError("Something went wrong while loading products.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, [search]);

  return (
    <>
      <Navbar onSearch={setSearch} />

      <div className="min-h-screen bg-neutral-50 pt-24 px-5 pb-16 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          {/* Header row */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">
                {search ? `Results for "${search}"` : "All Products"}
              </h1>
              {!loading && !error && (
                <p className="text-sm text-neutral-500 mt-1">
                  {products.length} {products.length === 1 ? "item" : "items"}{" "}
                  found
                </p>
              )}
            </div>
          </div>

          {/* Error state */}
          {error && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-neutral-700 font-medium mb-1">{error}</p>
              <p className="text-neutral-400 text-sm mb-4">
                Check your connection and try again.
              </p>
              <button
                onClick={() => setSearch((s) => s)}
                className="px-4 py-2 rounded-lg bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-700 transition-colors"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading skeletons */}
          {loading && !error && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white border border-neutral-200 overflow-hidden animate-pulse"
                >
                  <div className="aspect-square bg-neutral-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 w-3/4 bg-neutral-200 rounded" />
                    <div className="h-3 w-1/2 bg-neutral-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Product grid */}
          {!loading && !error && (
            <>
              {products.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {products.map((product, i) => (
                    <div
                      key={product._id}
                      className="opacity-0 animate-[fadeIn_0.4s_ease-out_forwards]"
                      style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
                    >
                      <Card product={product} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                    <svg
                      className="w-6 h-6 text-neutral-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                      />
                    </svg>
                  </div>
                  <p className="text-neutral-700 font-medium">
                    No products found
                  </p>
                  <p className="text-neutral-400 text-sm mt-1">
                    {search
                      ? `Try a different search term than "${search}"`
                      : "Check back later for new arrivals"}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}

export default Home;