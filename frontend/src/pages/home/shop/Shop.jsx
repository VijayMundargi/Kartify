import React, { useEffect, useMemo, useRef, useState } from "react";
import Navbar from "../../../components/navbar/Navbar";
import API from "../../../api/axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { Heart, X, Minus, Plus } from "lucide-react";
import { useWishlist } from "../wishlist/WishlistContext";

const PLACEHOLDER_IMAGE = "https://via.placeholder.com/800x600?text=No+Image";

const formatPrice = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function ProductCard({ product, onQuickView }) {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const wishlisted = isWishlisted(product?._id);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) { toast.error("Please sign in"); navigate("/login"); return; }
    if (!product?._id || wishlistLoading) return;
    try {
      setWishlistLoading(true);
      const result = await toggleWishlist(product._id);
      toast.success(result ? "Saved to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update wishlist");
    } finally { setWishlistLoading(false); }
  };

  return (
    <div onClick={() => onQuickView(product)} className="group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-sm">
      <div className="relative aspect-[4/3] bg-gray-50">
        <img src={product.images?.[0]?.url || PLACEHOLDER_IMAGE} alt={product.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
        <div className="absolute left-0 top-0 flex w-full items-start justify-between p-2.5">
          <div className="flex gap-1.5">
            {product.stock === 0 && <span className="rounded-md border border-gray-200 bg-gray-900 px-2 py-1 text-[10px] font-medium text-white">Out of stock</span>}
            {product.stock > 0 && product.stock < 10 && <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700">{product.stock} left</span>}
          </div>
          <button type="button" onClick={handleWishlist} disabled={wishlistLoading} className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white shadow-sm hover:bg-gray-50 disabled:opacity-50">
            {wishlistLoading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" /> : <Heart className={`h-4 w-4 ${wishlisted ? "fill-gray-900 text-gray-900" : "text-gray-500"}`} />}
          </button>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{product.category || "General"}</p>
        <h3 className="mt-1 line-clamp-1 text-[13px] font-semibold text-gray-900">{product.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-[32px] text-[12px] leading-4 text-gray-500">{product.description || "Business grade product"}</p>
        <div className="mt-3 flex items-end justify-between">
          <div><p className="text-[14px] font-semibold text-gray-900">{formatPrice(product.price)}</p><p className={`text-[11px] ${product.stock > 0 ? "text-gray-500" : "text-red-600"}`}>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</p></div>
          <span className="text-[11px] font-medium text-gray-500 group-hover:text-gray-900">View →</span>
        </div>
      </div>
    </div>
  );
}

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [wishlistLoadingModal, setWishlistLoadingModal] = useState(false);
  const navigate = useNavigate();
  const closeButtonRef = useRef(null);
  const modalRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      try { const { data } = await API.get("/product/product"); if (!cancelled) setProducts(Array.isArray(data.product) ? data.product : []); }
      catch { if (!cancelled) toast.error("Failed to load products"); }
      finally { if (!cancelled) setLoading(false); }
    };
    fetchProducts();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!selectedProduct) return;
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement;
    document.body.style.overflow = "hidden";
    setQuantity(1); setActiveImage(0);
    const handler = (e) => {
      if (e.key === "Escape") { e.preventDefault(); setSelectedProduct(null); return; }
      if (e.key !== "Tab") return;
      const nodes = modalRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!nodes?.length) return;
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handler);
    const raf = requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => { cancelAnimationFrame(raf); document.body.style.overflow = prevOverflow; document.removeEventListener("keydown", handler); prevActive?.focus?.(); };
  }, [selectedProduct]);

  const categories = useMemo(() => {
    const s = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(s)];
  }, [products]);

  const filteredAndSorted = useMemo(() => {
    let result = [...products];
    const q = searchQuery.trim().toLowerCase();
    if (q) result = result.filter((p) => String(p.name || "").toLowerCase().includes(q) || String(p.description || "").toLowerCase().includes(q));
    if (selectedCategory !== "All") result = result.filter((p) => p.category === selectedCategory);
    if (sortBy === "price-low") result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sortBy === "price-high") result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (sortBy === "name") result.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    return result;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const handleWishlistModal = async (e) => {
    if (!selectedProduct?._id) return;
    e?.preventDefault(); e?.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) { toast.error("Please sign in"); navigate("/login"); return; }
    if (wishlistLoadingModal) return;
    try { setWishlistLoadingModal(true); const result = await toggleWishlist(selectedProduct._id); toast.success(result ? "Saved" : "Removed"); }
    catch (err) { toast.error(err?.response?.data?.message || "Wishlist failed"); }
    finally { setWishlistLoadingModal(false); }
  };

  const handleAddToCart = async (productId, requestedQuantity = 1, event) => {
    event?.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) { toast.error("Please sign in"); navigate("/login"); return; }
    try { setAddingId(productId); const { data } = await API.post("/cart/add", { productId, quantity: requestedQuantity }); toast.success(data.message || "Added to cart"); setSelectedProduct(null); }
    catch (err) { toast.error(err.response?.data?.message || "Failed to add"); }
    finally { setAddingId(null); }
  };

  const selectedStock = Number(selectedProduct?.stock || 0);
  const selectedPrice = Number(selectedProduct?.price || 0);
  const selectedComparePrice = Number(selectedProduct?.comparePrice || 0);
  const selectedImage = selectedProduct?.images?.[activeImage]?.url || selectedProduct?.images?.[0]?.url || PLACEHOLDER_IMAGE;
  const isSelectedWishlisted = isWishlisted(selectedProduct?._id);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-6">
            <div className="flex items-center gap-2 text-[11px] text-gray-500"><span>Home</span><span>/</span><span className="text-gray-900">Catalog</span></div>
            <div className="mt-2 flex items-end justify-between">
              <div><h1 className="text-[22px] font-semibold tracking-tight text-gray-900">Product Catalog</h1><p className="mt-1 text-[12px] text-gray-500">{filteredAndSorted.length} products • Business pricing available</p></div>
            </div>
          </div>
        </div>

        <div className="sticky top-[64px] z-20 border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-3 lg:flex-row lg:items-center">
            <div className="relative w-full lg:w-[320px]"><input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search products, SKU..." className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />{searchQuery && <button onClick={() => setSearchQuery("")} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-md hover:bg-gray-100"><X className="h-3.5 w-3.5" /></button>}</div>
            <div className="flex flex-1 items-center gap-2 overflow-x-auto">
              {categories.map((c) => (<button key={c} onClick={() => setSelectedCategory(c)} className={`h-8 shrink-0 rounded-md border px-3 text-[12px] font-medium ${selectedCategory === c ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"}`}>{c}</button>))}
            </div>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="h-9 rounded-md border border-gray-300 bg-white px-3 text-[12px] font-medium focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"><option value="featured">Featured</option><option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option><option value="name">Name: A-Z</option></select>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-6 py-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-[280px] animate-pulse rounded-lg border border-gray-200 bg-white" />)}</div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white py-16 text-center"><p className="text-[14px] font-medium text-gray-900">No products found</p><p className="mt-1 text-[12px] text-gray-500">Try adjusting search or category</p><button onClick={() => { setSearchQuery(""); setSelectedCategory("All"); setSortBy("featured"); }} className="mt-4 h-9 rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black">Clear filters</button></div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filteredAndSorted.map((product) => <ProductCard key={product._id} product={product} onQuickView={setSelectedProduct} />)}</div>
          )}
          {!loading && filteredAndSorted.length > 0 && <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 text-[11px] text-gray-500"><span>{filteredAndSorted.length} of {products.length} products</span><span>Net pricing • GST invoice</span></div>}
        </div>
      </main>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setSelectedProduct(null)} className="absolute inset-0 bg-black/50" />
          <div ref={modalRef} role="dialog" aria-modal="true" className="relative flex max-h-[90vh] w-full max-w-[880px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
            <button ref={closeButtonRef} onClick={() => setSelectedProduct(null)} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"><X className="h-4 w-4" /></button>
            <div className="flex-1 overflow-y-auto">
              <div className="grid lg:grid-cols-[1fr_1fr]">
                <div className="border-b border-gray-200 bg-gray-50 p-4 lg:border-b-0 lg:border-r">
                  <div className="aspect-[4/3] overflow-hidden rounded-md border border-gray-200 bg-white"><img src={selectedImage} alt={selectedProduct.name} className="h-full w-full object-cover" /></div>
                  {selectedProduct.images?.length > 1 && <div className="mt-3 flex gap-2">{selectedProduct.images.slice(0, 4).map((img, idx) => <button key={idx} onClick={() => setActiveImage(idx)} className={`h-16 w-16 overflow-hidden rounded-md border ${activeImage === idx ? "border-gray-900" : "border-gray-200"}`}><img src={img.url} alt="" className="h-full w-full object-cover" /></button>)}</div>}
                </div>
                <div className="p-6">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{selectedProduct.category}</p>
                  <h2 className="mt-1 text-[18px] font-semibold leading-tight text-gray-900">{selectedProduct.name}</h2>
                  <div className="mt-3 flex items-baseline gap-2"><span className="text-[20px] font-semibold text-gray-900">{formatPrice(selectedPrice)}</span>{selectedComparePrice > selectedPrice && <span className="text-[12px] text-gray-500 line-through">{formatPrice(selectedComparePrice)}</span>}</div>
                  <p className="mt-4 text-[12px] leading-5 text-gray-600">{selectedProduct.description || "Professional grade product built for business use."}</p>
                  <div className="mt-6 rounded-md border border-gray-200 bg-gray-50 p-3 text-[11px] text-gray-600">SKU: {selectedProduct._id?.slice(-8).toUpperCase()} • {selectedStock} units available • GST invoice</div>
                  <div className="mt-6">
                    <div className="flex items-center gap-3"><span className="text-[12px] font-medium text-gray-700">Qty</span><div className="inline-flex items-center rounded-md border border-gray-200"><button onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} className="grid h-8 w-8 place-items-center hover:bg-gray-50 disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button><span className="w-10 text-center text-[12px] font-medium">{quantity}</span><button onClick={() => setQuantity((q) => Math.min(selectedStock, q + 1))} disabled={selectedStock === 0 || quantity >= selectedStock} className="grid h-8 w-8 place-items-center hover:bg-gray-50 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button></div></div>
                    <div className="mt-4 flex gap-2"><button onClick={() => handleAddToCart(selectedProduct._id, quantity)} disabled={selectedStock === 0 || addingId === selectedProduct._id} className="flex h-10 flex-1 items-center justify-center rounded-md bg-gray-900 text-sm font-medium text-white hover:bg-black disabled:bg-gray-200 disabled:text-gray-500">{addingId === selectedProduct._id ? "Adding..." : selectedStock > 0 ? `Add to Cart • ${formatPrice(selectedPrice * quantity)}` : "Out of Stock"}</button><button onClick={handleWishlistModal} disabled={wishlistLoadingModal} className={`grid h-10 w-10 place-items-center rounded-md border ${isSelectedWishlisted ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white hover:bg-gray-50"}`}>{wishlistLoadingModal ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" /> : <Heart className={`h-4 w-4 ${isSelectedWishlisted ? "fill-white" : ""}`} />}</button></div>
                    <p className="mt-3 text-center text-[11px] text-gray-500">Secure checkout • Business account pricing</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
