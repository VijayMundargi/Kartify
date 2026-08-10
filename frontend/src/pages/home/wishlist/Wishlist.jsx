import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../../api/axios";
import Navbar from "../../../components/navbar/Navbar";
import { useWishlist } from "./WishlistContext";
import { X, Minus, Plus } from "lucide-react";

const PLACEHOLDER_IMAGE = "https://via.placeholder.com/800x600?text=No+Image";
const formatPrice = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function Wishlist() {
  const navigate = useNavigate();
  const { toggleWishlist } = useWishlist();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [addingId, setAddingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const closeButtonRef = useRef(null);
  const modalRef = useRef(null);

  const fetchWishlist = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/wishlist");
      setWishlist(data?.wishlist || []);
    } catch (err) {
      if (err.response?.status === 401) { toast.error("Please sign in"); navigate("/login"); return; }
      toast.error(err.response?.data?.message || "Failed to load wishlist");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchWishlist(); }, []);

  useEffect(() => {
    if (!selectedProduct) return;
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement;
    document.body.style.overflow = "hidden";
    setQuantity(1); setActiveImage(0);
    const handler = (e) => {
      if (e.key === "Escape") { e.preventDefault(); setSelectedProduct(null); return; }
      if (e.key !== "Tab") return;
      const nodes = modalRef.current?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!nodes?.length) return;
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handler);
    const raf = requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => { cancelAnimationFrame(raf); document.body.style.overflow = prevOverflow; document.removeEventListener("keydown", handler); prevActive?.focus?.(); };
  }, [selectedProduct]);

  const removeWishlist = async (productId, e) => {
    e?.stopPropagation();
    try { setRemovingId(productId); await toggleWishlist(productId); setWishlist((cur) => cur.filter((p) => p._id !== productId)); if (selectedProduct?._id === productId) setSelectedProduct(null); toast.success("Removed from wishlist"); }
    catch (err) { toast.error(err.response?.data?.message || "Failed to remove"); }
    finally { setRemovingId(null); }
  };

  const addToCart = async (product, e, requestedQty = 1) => {
    e?.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) { toast.error("Please sign in"); navigate("/login"); return; }
    try { setAddingId(product._id); const { data } = await API.post("/cart/add", { productId: product._id, quantity: requestedQty }); toast.success(data?.message || "Added to cart"); }
    catch (err) { toast.error(err.response?.data?.message || "Failed to add"); }
    finally { setAddingId(null); }
  };

  const selectedStock = Number(selectedProduct?.stock || 0);
  const selectedPrice = Number(selectedProduct?.price || 0);
  const selectedComparePrice = Number(selectedProduct?.comparePrice || 0);
  const discount = selectedComparePrice > selectedPrice ? Math.round(((selectedComparePrice - selectedPrice) / selectedComparePrice) * 100) : 0;
  const selectedImage = selectedProduct?.images?.[activeImage]?.url || selectedProduct?.images?.[0]?.url || PLACEHOLDER_IMAGE;

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FAFAFA] pt-[64px]">
          <div className="mx-auto max-w-6xl px-6 py-6">
            <div className="h-6 w-32 animate-pulse rounded bg-gray-200" />
            <div className="mt-6 rounded-lg border border-gray-200 bg-white"><div className="h-12 border-b border-gray-200 bg-gray-50" />{[1,2,3].map((i)=><div key={i} className="flex gap-4 border-b border-gray-100 p-4 last:border-0"><div className="h-16 w-16 animate-pulse rounded-md bg-gray-100" /><div className="flex-1 space-y-2"><div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" /><div className="h-3 w-1/2 animate-pulse rounded bg-gray-100" /></div></div>)}</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-6">
            <div className="flex items-center gap-2 text-[11px] text-gray-500"><span>Account</span><span>/</span><span className="text-gray-900">Wishlist</span></div>
            <div className="mt-3 flex items-end justify-between gap-4">
              <div><h1 className="text-[20px] font-semibold tracking-tight text-gray-900">Wishlist</h1><p className="mt-1 text-[12px] text-gray-500">{wishlist.length === 0 ? "No saved items" : `${wishlist.length} saved products • Ready for procurement`}</p></div>
              <button onClick={() => navigate("/shop")} className="hidden h-9 items-center rounded-md border border-gray-200 bg-white px-4 text-[13px] font-medium hover:bg-gray-50 sm:inline-flex">Browse catalog</button>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-6 py-6">
          {wishlist.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-md border border-gray-200 bg-gray-50"><span className="text-[18px]">♡</span></div>
              <h2 className="mt-4 text-[14px] font-semibold text-gray-900">Your wishlist is empty</h2>
              <p className="mt-1 text-[12px] text-gray-500">Save products to review later with your team</p>
              <div className="mt-6 flex justify-center gap-2"><button onClick={() => navigate("/shop")} className="h-9 rounded-md bg-gray-900 px-5 text-sm font-medium text-white hover:bg-black">Explore products</button><button onClick={() => navigate("/")} className="h-9 rounded-md border border-gray-200 bg-white px-5 text-sm font-medium hover:bg-gray-50">Go home</button></div>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between text-[11px] text-gray-500"><span className="font-medium text-gray-900">{wishlist.length} products</span><span>GST invoice • Business pricing</span></div>

              <div className="hidden overflow-hidden rounded-lg border border-gray-200 bg-white lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead><tr className="border-b border-gray-200 bg-gray-50"><th className="px-5 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500">Product</th><th className="px-5 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500">Price</th><th className="px-5 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-gray-500">Stock</th><th className="px-5 py-2.5 text-right text-[11px] font-medium uppercase tracking-wide text-gray-500">Action</th></tr></thead>
                    <tbody className="divide-y divide-gray-100">
                      {wishlist.map((product) => {
                        const stock = Number(product.stock || 0); const price = Number(product.price || 0); const compare = Number(product.comparePrice || 0); const isOut = stock === 0; const low = stock > 0 && stock < 10;
                        return (
                          <tr key={product._id} onClick={() => setSelectedProduct(product)} className="cursor-pointer hover:bg-gray-50">
                            <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="h-16 w-16 overflow-hidden rounded-md border border-gray-200 bg-gray-50"><img src={product.images?.[0]?.url || PLACEHOLDER_IMAGE} alt={product.name} className="h-full w-full object-cover" /></div><div className="min-w-0"><p className="line-clamp-1 text-[13px] font-medium text-gray-900">{product.name}</p><p className="text-[11px] text-gray-500">{product.category || "General"} • SKU {product._id.slice(-6).toUpperCase()}</p></div></div></td>
                            <td className="px-5 py-4"><span className="text-[13px] font-semibold text-gray-900">{formatPrice(price)}</span>{compare > price && <span className="ml-2 text-[11px] text-gray-500 line-through">{formatPrice(compare)}</span>}</td>
                            <td className="px-5 py-4">{isOut ? <span className="rounded-md border border-gray-200 bg-gray-100 px-2 py-1 text-[11px] font-medium text-gray-600">Out of stock</span> : low ? <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-700">{stock} left</span> : <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700">In stock • {stock}</span>}</td>
                            <td className="px-5 py-4"><div className="flex items-center justify-end gap-2"><button onClick={(e) => removeWishlist(product._id, e)} disabled={removingId === product._id} className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50"><X className="h-3.5 w-3.5" /></button><button onClick={(e) => addToCart(product, e, 1)} disabled={isOut || addingId === product._id} className={`h-8 rounded-md px-3 text-[12px] font-medium ${isOut ? "bg-gray-100 text-gray-400" : "bg-gray-900 text-white hover:bg-black"}`}>{addingId === product._id ? "..." : isOut ? "Out" : "Add"}</button></div></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-3 lg:hidden">
                {wishlist.map((product) => {
                  const stock = Number(product.stock || 0); const price = Number(product.price || 0); const isOut = stock === 0;
                  return (
                    <div key={product._id} onClick={() => setSelectedProduct(product)} className="flex gap-3 rounded-lg border border-gray-200 bg-white p-3">
                      <div className="h-20 w-20 overflow-hidden rounded-md border border-gray-200 bg-gray-50"><img src={product.images?.[0]?.url || PLACEHOLDER_IMAGE} alt={product.name} className="h-full w-full object-cover" /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2"><h3 className="line-clamp-1 pr-2 text-[13px] font-medium text-gray-900">{product.name}</h3><button onClick={(e) => removeWishlist(product._id, e)} className="grid h-6 w-6 place-items-center rounded-md border border-gray-200 bg-white"><X className="h-3 w-3" /></button></div>
                        <p className="mt-1 text-[13px] font-semibold text-gray-900">{formatPrice(price)}</p>
                        <p className="mt-0.5 text-[11px] text-gray-500">{isOut ? "Out of stock" : `${stock} in stock`}</p>
                        <div className="mt-2 flex gap-2"><button onClick={(e) => { e.stopPropagation(); setSelectedProduct(product); }} className="h-8 flex-1 rounded-md border border-gray-200 bg-white text-[12px] font-medium">View</button><button onClick={(e) => addToCart(product, e, 1)} disabled={isOut || addingId === product._id} className={`h-8 flex-1 rounded-md text-[12px] font-medium ${isOut ? "bg-gray-100 text-gray-400" : "bg-gray-900 text-white"}`}>{isOut ? "Sold out" : "Add"}</button></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setSelectedProduct(null)} className="absolute inset-0 bg-black/50" />
          <div ref={modalRef} role="dialog" aria-modal="true" className="relative flex max-h-[90vh] w-full max-w-[880px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
            <button ref={closeButtonRef} onClick={() => setSelectedProduct(null)} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"><X className="h-4 w-4" /></button>
            <div className="flex-1 overflow-y-auto">
              <div className="grid lg:grid-cols-2">
                <div className="border-b border-gray-200 bg-gray-50 p-4 lg:border-b-0 lg:border-r">
                  <div className="aspect-[4/3] overflow-hidden rounded-md border border-gray-200 bg-white"><img src={selectedImage} alt={selectedProduct.name} className="h-full w-full object-cover" /></div>
                  {selectedProduct.images?.length > 1 && <div className="mt-3 flex gap-2">{selectedProduct.images.slice(0,4).map((img,i)=><button key={i} onClick={()=>setActiveImage(i)} className={`h-14 w-14 overflow-hidden rounded-md border ${activeImage===i ? "border-gray-900" : "border-gray-200"}`}><img src={img.url} alt="" className="h-full w-full object-cover" /></button>)}</div>}
                </div>
                <div className="p-6">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{selectedProduct.category}</p>
                  <h2 className="mt-1 text-[18px] font-semibold leading-tight text-gray-900">{selectedProduct.name}</h2>
                  <div className="mt-3 flex items-baseline gap-2"><span className="text-[18px] font-semibold text-gray-900">{formatPrice(selectedPrice)}</span>{selectedComparePrice > selectedPrice && <><span className="text-[12px] text-gray-500 line-through">{formatPrice(selectedComparePrice)}</span>{discount>0 && <span className="rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700 border border-red-200">-{discount}%</span>}</>}</div>
                  <p className="mt-3 text-[12px] leading-5 text-gray-600">{selectedProduct.description || "Business grade product"}</p>
                  <div className={`mt-4 inline-flex rounded-md border px-2 py-1 text-[11px] font-medium ${selectedStock>0 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-gray-200 bg-gray-50 text-gray-600"}`}>{selectedStock>0 ? `${selectedStock} in stock` : "Out of stock"}</div>
                  <div className="mt-6">
                    <div className="flex items-center gap-3"><span className="text-[12px] font-medium text-gray-700">Qty</span><div className="inline-flex items-center rounded-md border border-gray-200"><button onClick={()=>setQuantity((q)=>Math.max(1,q-1))} disabled={quantity<=1} className="grid h-8 w-8 place-items-center hover:bg-gray-50 disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button><span className="w-10 text-center text-[12px] font-medium">{quantity}</span><button onClick={()=>setQuantity((q)=>Math.min(selectedStock||99,q+1))} disabled={selectedStock===0 || quantity>=selectedStock} className="grid h-8 w-8 place-items-center hover:bg-gray-50 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button></div></div>
                    <div className="mt-4 flex gap-2"><button onClick={(e)=>addToCart(selectedProduct,e,quantity)} disabled={selectedStock===0 || addingId===selectedProduct._id} className="flex h-10 flex-1 items-center justify-center rounded-md bg-gray-900 text-sm font-medium text-white hover:bg-black disabled:bg-gray-200 disabled:text-gray-500">{addingId===selectedProduct._id ? "Adding..." : selectedStock>0 ? `Add to Cart • ${formatPrice(selectedPrice*quantity)}` : "Out of Stock"}</button><button onClick={(e)=>removeWishlist(selectedProduct._id,e)} disabled={removingId===selectedProduct._id} className="h-10 rounded-md border border-red-200 px-4 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">Remove</button></div>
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
