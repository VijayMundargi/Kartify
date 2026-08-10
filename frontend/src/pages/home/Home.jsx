import { useCallback, useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../api/axios.js";
import Navbar from "../../components/navbar/Navbar.jsx";
import toast from "react-hot-toast";
import { Search, ShoppingBag, X, Minus, Plus, ArrowRight } from "lucide-react";

const formatPrice = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const PLACEHOLDER = "https://via.placeholder.com/800x600?text=No+Image";

function QuickViewModal({ product, open, onClose }) {
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setQty(1);
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open || !product) return null;

  const handleAdd = async () => {
    const token = localStorage.getItem("token");
    if (!token) { toast.error("Please sign in"); navigate("/login"); return; }
    try {
      setAdding(true);
      const { data } = await API.post("/cart/add", { productId: product._id, quantity: qty });
      toast.success(data.message || "Added to cart");
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to add");
    } finally { setAdding(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/50" />
      <div className="relative flex max-h-[90vh] w-full max-w-[840px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
        <button onClick={onClose} className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50"><X className="h-4 w-4" /></button>
        <div className="flex-1 overflow-y-auto">
          <div className="grid lg:grid-cols-[1fr_1fr]">
            <div className="border-b border-gray-200 bg-gray-50 p-4 lg:border-b-0 lg:border-r">
              <div className="aspect-[4/3] overflow-hidden rounded-md border border-gray-200 bg-white"><img src={product.images?.[0]?.url || PLACEHOLDER} alt={product.name} className="h-full w-full object-cover" /></div>
              {product.images?.length > 1 && <div className="mt-3 flex gap-2">{product.images.slice(0,4).map((img,i)=><div key={i} className="h-14 w-14 overflow-hidden rounded-md border border-gray-200"><img src={img.url} alt="" className="h-full w-full object-cover" /></div>)}</div>}
            </div>
            <div className="p-6">
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{product.category || "General"}</p>
              <h2 className="mt-1 text-[18px] font-semibold leading-tight text-gray-900">{product.name}</h2>
              <p className="mt-1 text-[11px] text-gray-500">{product.stock > 0 ? `${product.stock} units available` : "Out of stock"} • SKU {product._id.slice(-6).toUpperCase()}</p>
              <div className="mt-4 flex items-baseline gap-2"><span className="text-[20px] font-semibold text-gray-900">{formatPrice(product.price)}</span>{product.comparePrice && <span className="text-[12px] text-gray-500 line-through">{formatPrice(product.comparePrice)}</span>}</div>
              <p className="mt-4 text-[12px] leading-5 text-gray-600">{product.description || "Professional grade product built for business procurement."}</p>
              <div className="mt-6 rounded-md border border-gray-200 bg-gray-50 p-3 text-[11px] text-gray-600">GST invoice available • Business pricing • Net 30 for verified accounts</div>
              <div className="mt-6 flex items-center gap-3"><span className="text-[12px] font-medium text-gray-700">Qty</span><div className="inline-flex items-center rounded-md border border-gray-200"><button onClick={()=>setQty((q)=>Math.max(1,q-1))} className="grid h-8 w-8 place-items-center hover:bg-gray-50"><Minus className="h-3.5 w-3.5" /></button><span className="w-10 text-center text-[12px] font-medium">{qty}</span><button onClick={()=>setQty((q)=>Math.min(product.stock||99,q+1))} className="grid h-8 w-8 place-items-center hover:bg-gray-50"><Plus className="h-3.5 w-3.5" /></button></div><Link to={`/product/${product._id}`} onClick={onClose} className="ml-auto text-[11px] font-medium text-gray-600 underline hover:text-gray-900">Full details</Link></div>
              <button onClick={handleAdd} disabled={product.stock===0 || adding} className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-gray-900 text-sm font-medium text-white hover:bg-black disabled:bg-gray-200 disabled:text-gray-500">{adding ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <ShoppingBag className="h-4 w-4" />}{adding ? "Adding..." : `Add to Cart • ${formatPrice(product.price*qty)}`}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, onQuickView }) {
  return (
    <div onClick={()=>onQuickView(product)} className="group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-sm">
      <div className="relative aspect-[4/3] bg-gray-50"><img src={product.images?.[0]?.url || PLACEHOLDER} alt={product.name} className="h-full w-full object-cover" /><div className="absolute left-2 top-2 flex gap-1.5">{product.stock===0 && <span className="rounded-md bg-gray-900 px-2 py-1 text-[10px] font-medium text-white">Out</span>}{product.stock>0 && product.stock<10 && <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700">{product.stock} left</span>}</div></div>
      <div className="p-4"><p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{product.category || "General"}</p><h3 className="mt-1 line-clamp-1 text-[13px] font-semibold text-gray-900">{product.name}</h3><div className="mt-2 flex items-end justify-between"><p className="text-[14px] font-semibold text-gray-900">{formatPrice(product.price)}</p><span className="text-[11px] text-gray-500 group-hover:text-gray-900">View →</span></div></div>
    </div>
  );
}

function SkeletonCard() {
  return <div className="h-[240px] animate-pulse rounded-lg border border-gray-200 bg-white" />;
}

function ErrorState({ onRetry }) {
  return <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center"><p className="text-[13px] font-medium text-red-800">Failed to load catalog</p><p className="mt-1 text-[12px] text-red-600">Check connection and retry</p><button onClick={onRetry} className="mt-4 h-8 rounded-md bg-gray-900 px-4 text-xs font-medium text-white hover:bg-black">Retry</button></div>;
}

function EmptyState({ search }) {
  return <div className="rounded-lg border border-dashed border-gray-300 bg-white py-16 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-md border border-gray-200 bg-gray-50"><Search className="h-5 w-5 text-gray-400" /></div><p className="mt-3 text-[14px] font-medium text-gray-900">No products found</p><p className="mt-1 text-[12px] text-gray-500">{search ? `No results for "${search}"` : "Catalog is empty"}</p><Link to="/shop" className="mt-4 inline-flex h-8 items-center rounded-md bg-gray-900 px-4 text-xs font-medium text-white hover:bg-black">Browse shop<ArrowRight className="ml-1 h-3.5 w-3.5" /></Link></div>;
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => { const id = setTimeout(()=>setDebouncedSearch(search),300); return ()=>clearTimeout(id); }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchProducts = async () => {
      setLoading(true); setError(null);
      try { const { data } = await API.get("/product/product", { params: { search: debouncedSearch }, signal: controller.signal }); setProducts(data.product ?? []); }
      catch (err) { if (err.name !== "CanceledError") setError("Unable to load"); }
      finally { setLoading(false); }
    };
    fetchProducts();
    return () => controller.abort();
  }, [debouncedSearch, retryCount]);

  const handleRetry = useCallback(()=>setRetryCount((c)=>c+1), []);
  const categories = useMemo(()=>{ const s = new Set(products.map((p)=>p.category).filter(Boolean)); return Array.from(s).slice(0,5); }, [products]);

  return (
    <>
      <Navbar onSearch={setSearch} />
      <div className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div><div className="inline-flex items-center rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-600">B2B CATALOG • VERIFIED SUPPLIER</div><h1 className="mt-3 text-[28px] font-semibold tracking-tight text-gray-900">Procurement Catalog</h1><p className="mt-2 max-w-xl text-[13px] leading-5 text-gray-500">Business pricing, GST invoices and bulk ordering. Search 300ms live filter.</p>{categories.length>0 && <div className="mt-4 flex flex-wrap gap-1.5">{categories.map((c)=><button key={c} onClick={()=>setSearch(c)} className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:border-gray-900 hover:text-gray-900">{c}</button>)}</div>}</div>
              <div className="w-full lg:w-[360px]"><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search SKU, product, category..." className="h-10 w-full rounded-md border border-gray-300 bg-white pl-9 pr-8 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />{search && <button onClick={()=>setSearch("")} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-md hover:bg-gray-100"><X className="h-3.5 w-3.5" /></button>}</div><p className="mt-2 text-[11px] text-gray-500">{debouncedSearch ? `Filtered for "${debouncedSearch}"` : "Live search • Try 'laptop' or 'chair'"}</p></div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-6 py-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-[13px] font-semibold text-gray-900">{debouncedSearch ? `Results for "${debouncedSearch}"` : "All Products"}</h2>{!loading && !error && <p className="text-[11px] text-gray-500">{products.length} items</p>}</div>
          {error && <ErrorState onRetry={handleRetry} />}
          {loading && !error && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({length:8}).map((_,i)=><SkeletonCard key={i} />)}</div>}
          {!loading && !error && (products.length>0 ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((p)=><ProductCard key={p._id} product={p} onQuickView={setSelectedProduct} />)}</div> : <EmptyState search={debouncedSearch} />)}
          {!loading && products.length>0 && <div className="mt-6 rounded-lg border border-gray-200 bg-white px-4 py-3 text-[11px] text-gray-500 flex justify-between"><span>Showing {products.length} products</span><Link to="/shop" className="font-medium text-gray-900 hover:underline">View full catalog →</Link></div>}
        </div>
      </div>

      <QuickViewModal product={selectedProduct} open={!!selectedProduct} onClose={()=>setSelectedProduct(null)} />
    </>
  );
}
