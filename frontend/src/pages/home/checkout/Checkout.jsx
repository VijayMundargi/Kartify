import React, { useEffect, useMemo, useRef, useState } from "react";
import Navbar from "../../../components/navbar/Navbar.jsx";
import toast from "react-hot-toast";
import API from "../../../api/axios.js";
import {
  MapPin,
  Wallet,
  Smartphone,
  CreditCard,
  Package,
  Truck,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Home,
  LocateFixed,
} from "lucide-react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "react-router-dom";

const DEFAULT_MAP_CENTER = [12.9716, 77.5946];
const NOMINATIM_URL = "https://nominatim.openstreetmap.org";

const emptyAddress = {
  fullName: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  isDefault: false,
  latitude: null,
  longitude: null,
  formattedAddress: "",
};

const PAYMENT_METHODS = [
  { value: "COD", label: "Cash on Delivery", desc: "Pay on delivery", icon: Wallet },
  { value: "UPI", label: "UPI & Wallets", desc: "GPay, PhonePe, Paytm", icon: Smartphone },
  { value: "CARD", label: "Card Payment", desc: "Visa, Mastercard, Rupay", icon: CreditCard },
];

const LOCATION_FIELDS = new Set(["street", "city", "state", "pincode", "country"]);

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const hasCoordinates = (value) => {
  return toNullableNumber(value?.latitude) !== null && toNullableNumber(value?.longitude) !== null;
};

const formatPrice = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const addressToSearchText = (address) => {
  return [address?.street, address?.city, address?.state, address?.pincode, address?.country].filter(Boolean).join(", ");
};

const getLocationPayload = (address) => {
  const latitude = toNullableNumber(address?.latitude);
  const longitude = toNullableNumber(address?.longitude);
  if (latitude === null || longitude === null) return {};
  return { latitude, longitude, location: { type: "Point", coordinates: [longitude, latitude] } };
};

const mapCartToItems = (cartDoc) => {
  return (cartDoc?.items || []).map((item) => {
    const product = typeof item.product === "object" ? item.product : null;
    return {
      _id: item._id || item.id || product?._id || item.product,
      name: product?.name || item.name || "Product",
      price: Number(product?.price ?? item.price ?? 0),
      qty: Number(item.quantity ?? item.qty ?? 1),
      images: product?.images || item.images || [],
    };
  });
};

const mapSavedAddress = (doc) => {
  const coordinates = doc.location?.coordinates || doc.coordinates || [];
  const latitude = toNullableNumber(doc.latitude ?? doc.lat ?? coordinates[1]);
  const longitude = toNullableNumber(doc.longitude ?? doc.lng ?? coordinates[0]);
  return {
    _id: doc._id || doc.id,
    fullName: doc.fullName || "",
    phone: doc.phone || "",
    street: doc.addressLine1 || doc.addressLine2 || doc.street || "",
    city: doc.city || "",
    state: doc.state || "",
    pincode: doc.postalCode || doc.pincode || "",
    country: doc.country || "India",
    isDefault: Boolean(doc.isDefault),
    latitude,
    longitude,
    formattedAddress: doc.formattedAddress || "",
  };
};

const fetchNominatim = async (endpoint, params, signal) => {
  const url = new URL(`${NOMINATIM_URL}/${endpoint}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  });
  const res = await fetch(url.toString(), {
    signal,
    headers: { Accept: "application/json", "Accept-Language": "en-IN,en" },
  });
  if (!res.ok) throw new Error("Location service unavailable");
  return res.json();
};

const searchNominatim = (query, signal) => {
  return fetchNominatim("search", { q: query, format: "jsonv2", addressdetails: 1, limit: 5, countrycodes: "in", "accept-language": "en" }, signal);
};

const reverseNominatim = (latitude, longitude, signal) => {
  return fetchNominatim("reverse", { lat: latitude, lon: longitude, format: "jsonv2", addressdetails: 1, zoom: 18, "accept-language": "en" }, signal);
};

const mapNominatimResultToAddress = (result, currentAddress) => {
  const a = result?.address || {};
  const street = [a.house_number, a.road || a.pedestrian || a.footway || a.path, a.neighbourhood || a.suburb].filter(Boolean).join(", ");
  const city = a.city || a.town || a.village || a.municipality || a.county || "";
  const state = a.state || a.state_district || "";
  const pincode = a.postcode || "";
  const country = a.country || currentAddress.country || "India";
  return {
    ...currentAddress,
    street: street || currentAddress.street || "",
    city: city || currentAddress.city || "",
    state: state || currentAddress.state || "",
    pincode: pincode || currentAddress.pincode || "",
    country,
    latitude: toNullableNumber(result?.lat) ?? currentAddress.latitude,
    longitude: toNullableNumber(result?.lon) ?? currentAddress.longitude,
    formattedAddress: result?.display_name || currentAddress.formattedAddress || "",
  };
};

const mapPinIcon = L.divIcon({
  className: "custom-marker",
  html: `<div style="width:28px;height:28px;background:#111827;border:2px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center"><div style="width:6px;height:6px;background:white;border-radius:50%"></div></div>`,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
});

function RecenterMap({ center, zoom }) {
  const map = useMap();
  useEffect(() => { map.flyTo(center, zoom, { duration: 0.5 }); }, [map, center, zoom]);
  return null;
}

function AddressMap({ center, hasLocation }) {
  return (
    <div className="h-[240px] w-full overflow-hidden rounded-md border border-gray-200">
      <MapContainer center={center} zoom={hasLocation ? 15 : 11} scrollWheelZoom={false} dragging={false} doubleClickZoom={false} zoomControl={false} className="h-full w-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
        <RecenterMap center={center} zoom={hasLocation ? 15 : 11} />
        {hasLocation && <Marker position={center} icon={mapPinIcon} />}
      </MapContainer>
    </div>
  );
}

function AddressModal({ open, onClose, address, setAddress, errors, setErrors, onSave, saving, isEdit }) {
  const [locationQuery, setLocationQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocodeError, setGeocodeError] = useState("");
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const reverseControllerRef = useRef(null);
  const skipSearchRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const hasLocation = hasCoordinates(address);
  const mapCenter = hasLocation ? [Number(address.latitude), Number(address.longitude)] : DEFAULT_MAP_CENTER;

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement;
    document.body.style.overflow = "hidden";
    const handler = (e) => {
      if (e.key === "Escape") { e.preventDefault(); onCloseRef.current?.(); return; }
      if (e.key !== "Tab") return;
      const nodes = dialogRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!nodes?.length) return;
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handler);
    const raf = requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => { cancelAnimationFrame(raf); document.body.style.overflow = prevOverflow; document.removeEventListener("keydown", handler); prevActive?.focus?.(); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    skipSearchRef.current = true;
    setLocationQuery(address.formattedAddress || addressToSearchText(address));
    setSearchResults([]); setGeocodeError("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (skipSearchRef.current) { skipSearchRef.current = false; return; }
    const q = locationQuery.trim();
    if (q.length < 3) { setSearchResults([]); setSearching(false); return; }
    let controller;
    const t = setTimeout(async () => {
      controller = new AbortController();
      setSearching(true);
      try {
        const results = await searchNominatim(q, controller.signal);
        if (!controller.signal.aborted) setSearchResults(Array.isArray(results) ? results : []);
      } catch (err) { if (err.name !== "AbortError") setSearchResults([]); }
      finally { if (!controller.signal.aborted) setSearching(false); }
    }, 600);
    return () => { clearTimeout(t); controller?.abort(); };
  }, [locationQuery, open]);

  const inputClass = (field) => `h-10 w-full rounded-md border bg-white px-3 text-sm focus:outline-none focus:ring-1 ${errors[field] ? "border-red-300 focus:border-red-500 focus:ring-red-500" : "border-gray-300 focus:border-gray-900 focus:ring-gray-900"}`;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    const isLoc = LOCATION_FIELDS.has(name);
    setAddress((prev) => ({ ...prev, [name]: nextValue, ...(isLoc ? { latitude: null, longitude: null, formattedAddress: "" } : {}) }));
    if (isLoc) { setLocationQuery(""); setSearchResults([]); }
    if (errors[name]) { setErrors((prev) => { const n = { ...prev }; delete n[name]; return n; }); }
  };

  const handleSelectResult = (result) => {
    skipSearchRef.current = true;
    setAddress(mapNominatimResultToAddress(result, address));
    setLocationQuery(result.display_name || "");
    setSearchResults([]); setGeocodeError("");
    setErrors((prev) => { const n = { ...prev }; ["street", "city", "state", "pincode"].forEach((f) => delete n[f]); return n; });
  };

  const handleCoordinatePick = async (lat, lng) => {
    const nLat = toNullableNumber(lat); const nLng = toNullableNumber(lng);
    if (nLat === null || nLng === null) return;
    reverseControllerRef.current?.abort();
    const controller = new AbortController();
    reverseControllerRef.current = controller;
    setReverseLoading(true); setGeocodeError("");
    setAddress((prev) => ({ ...prev, latitude: nLat, longitude: nLng }));
    try {
      const result = await reverseNominatim(nLat, nLng, controller.signal);
      if (!controller.signal.aborted && result) {
        skipSearchRef.current = true;
        setAddress((prev) => mapNominatimResultToAddress(result, prev));
        setLocationQuery(result.display_name || "");
      }
    } catch (err) { if (err.name !== "AbortError") setGeocodeError("Could not fetch address details"); }
    finally { if (!controller.signal.aborted) setReverseLoading(false); }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) { toast.error("Geolocation not supported"); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); handleCoordinatePick(pos.coords.latitude, pos.coords.longitude); },
      (err) => { setLocating(false); if (err.code === 1) toast.error("Location permission denied"); else toast.error("Unable to get location"); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/50" />
      <div ref={dialogRef} role="dialog" aria-modal="true" className="relative flex max-h-[90vh] w-full max-w-[640px] flex-col rounded-lg border border-gray-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 className="text-[14px] font-semibold text-gray-900">{isEdit ? "Edit Address" : "Add Address"}</h3>
            <p className="text-[12px] text-gray-500">{isEdit ? "Update delivery address" : "Add new delivery location"}</p>
          </div>
          <button ref={closeButtonRef} onClick={onClose} className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 hover:bg-gray-50"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-gray-900">Delivery location</span>
              <button onClick={handleUseCurrentLocation} disabled={locating || reverseLoading} className="inline-flex h-7 items-center gap-1 rounded-md bg-gray-900 px-3 text-[11px] font-medium text-white hover:bg-black disabled:opacity-50">
                {locating ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <LocateFixed className="h-3 w-3" />}
                {locating ? "Locating" : "Current location"}
              </button>
            </div>
            <div className="relative mt-3">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input value={locationQuery} onChange={(e) => setLocationQuery(e.target.value)} placeholder="Search address, area, pincode" className="h-10 w-full rounded-md border border-gray-300 bg-white pl-9 pr-9 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
              {searching && <span className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />}
            </div>
            {searchResults.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-md border border-gray-200 bg-white">
                {searchResults.map((r, i) => (
                  <button key={`${r.place_id}-${i}`} onClick={() => handleSelectResult(r)} className="w-full px-3 py-2.5 text-left text-[13px] text-gray-700 hover:bg-gray-50 border-b border-gray-100 last:border-0">{r.display_name}</button>
                ))}
              </div>
            )}
            <div className="mt-3">
              {hasLocation ? <AddressMap center={mapCenter} hasLocation={hasLocation} /> : <div className="grid h-[180px] place-items-center rounded-md border border-dashed border-gray-300 bg-white text-center"><span className="text-[12px] text-gray-500">Search an address to preview location</span></div>}
              {hasLocation && <p className="mt-2 text-[11px] text-gray-500">{Number(address.latitude).toFixed(6)}, {Number(address.longitude).toFixed(6)}</p>}
              {geocodeError && <p className="mt-2 text-[11px] text-amber-600">{geocodeError}</p>}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-[11px] font-medium text-gray-700">Full Name *</label><input name="fullName" value={address.fullName} onChange={handleChange} className={inputClass("fullName")} placeholder="John Doe" /></div>
            <div><label className="mb-1 block text-[11px] font-medium text-gray-700">Phone *</label><input name="phone" maxLength={10} value={address.phone} onChange={handleChange} className={inputClass("phone")} placeholder="10-digit" /></div>
            <div className="col-span-2"><label className="mb-1 block text-[11px] font-medium text-gray-700">Street Address *</label><textarea name="street" rows={2} value={address.street} onChange={handleChange} className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-1 ${errors.street ? "border-red-300 focus:border-red-500 focus:ring-red-500" : "border-gray-300 focus:border-gray-900 focus:ring-gray-900"}`} placeholder="House no, street, area" /></div>
            <div><label className="mb-1 block text-[11px] font-medium text-gray-700">City *</label><input name="city" value={address.city} onChange={handleChange} className={inputClass("city")} placeholder="Bengaluru" /></div>
            <div><label className="mb-1 block text-[11px] font-medium text-gray-700">State *</label><input name="state" value={address.state} onChange={handleChange} className={inputClass("state")} placeholder="Karnataka" /></div>
            <div><label className="mb-1 block text-[11px] font-medium text-gray-700">Pincode *</label><input name="pincode" maxLength={6} value={address.pincode} onChange={handleChange} className={inputClass("pincode")} placeholder="560001" /></div>
            <div><label className="mb-1 block text-[11px] font-medium text-gray-700">Country</label><input name="country" value={address.country} onChange={handleChange} className="h-10 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm" /></div>
            <label className="col-span-2 mt-1 flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm"><input type="checkbox" name="isDefault" checked={address.isDefault} onChange={handleChange} className="h-4 w-4" /> Save as default</label>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-200 px-6 py-4">
          <button onClick={onClose} className="h-9 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium hover:bg-gray-50">Cancel</button>
          <button onClick={onSave} disabled={saving || reverseLoading} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-black disabled:opacity-50">
            {saving ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Check className="h-4 w-4" />}
            {isEdit ? "Save changes" : "Add address"}
          </button>
        </div>
      </div>
    </div>
  );
}

const Checkout = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [address, setAddress] = useState({ ...emptyAddress });
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [customerEmail, setCustomerEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (window.Razorpay) return;
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
  }, []);

  const fetchCart = async () => {
    try { setCartLoading(true); setCartError(null); const { data } = await API.get("/cart"); setCart(mapCartToItems(data.cart)); }
    catch (err) { setCartError(err.response?.data?.message || "Unable to load cart"); }
    finally { setCartLoading(false); }
  };

  const fetchAddresses = async () => {
    try {
      setAddressesLoading(true);
      const { data } = await API.get("/auth/me");
      const mapped = (data.user?.addresses || []).map(mapSavedAddress);
      setSavedAddresses(mapped);
      if (mapped.length > 0) {
        const def = mapped.find((a) => a.isDefault) || mapped[0];
        setSelectedAddressId((prev) => (prev && mapped.some((m) => m._id === prev) ? prev : def._id));
        setUseNewAddress(false);
      } else { setSelectedAddressId(null); setUseNewAddress(true); }
    } catch { setUseNewAddress(true); }
    finally { setAddressesLoading(false); }
  };

  useEffect(() => { fetchCart(); fetchAddresses(); }, []);

  useEffect(() => {
    try { const u = JSON.parse(localStorage.getItem("user") || "null"); if (u?.email) setCustomerEmail(u.email); if (u?.emailVerified) setOtpVerified(true); } catch {}
    API.get("/auth/me").then((res) => {
      const dbEmail = res.data?.user?.email; const dbVerified = res.data?.user?.emailVerified;
      if (dbEmail) setCustomerEmail((prev) => prev || dbEmail);
      if (dbVerified) { setOtpVerified(true); setOtpSent(true); }
    }).catch(() => {});
  }, []);

  useEffect(() => { if (resendTimer <= 0) return; const t = setTimeout(() => setResendTimer((s) => s - 1), 1000); return () => clearTimeout(t); }, [resendTimer]);

  const handleDeleteAddress = async (id) => {
    try { setDeletingId(id); await API.delete(`/auth/address/${id}`); toast.success("Address deleted"); if (selectedAddressId === id) setSelectedAddressId(null); if (editingId === id) { setEditingId(null); setAddressModalOpen(false); } await fetchAddresses(); }
    catch (err) { toast.error(err.response?.data?.message || "Unable to delete"); }
    finally { setDeletingId(null); }
  };

  const handleStartEdit = (saved) => {
    setEditingId(saved._id);
    setAddress({ fullName: saved.fullName, phone: saved.phone, street: saved.street, city: saved.city, state: saved.state, pincode: saved.pincode, country: saved.country, isDefault: saved.isDefault, latitude: saved.latitude, longitude: saved.longitude, formattedAddress: saved.formattedAddress || "" });
    setErrors({}); setAddressModalOpen(true);
  };

  const handleStartAdd = () => { setEditingId(null); setSelectedAddressId(null); setUseNewAddress(true); setAddress({ ...emptyAddress }); setErrors({}); setAddressModalOpen(true); };
  const closeAddressModal = () => { setErrors({}); setAddressModalOpen(false); setEditingId(null); };

  const validateAddress = () => {
    const req = ["fullName", "phone", "street", "city", "state", "pincode"]; const next = {};
    req.forEach((f) => { if (!String(address[f] || "").trim()) next[f] = "Required"; });
    if (address.phone && !/^\d{10}$/.test(String(address.phone).trim())) next.phone = "Invalid phone";
    if (address.pincode && !/^\d{6}$/.test(String(address.pincode).trim())) next.pincode = "Invalid pincode";
    setErrors(next); return Object.keys(next).length === 0;
  };

  const handleSaveAddress = async () => {
    if (!validateAddress()) { toast.error("Complete required fields"); return; }
    const payload = { fullName: address.fullName, phone: address.phone, addressLine1: address.street, addressLine2: "", city: address.city, state: address.state, postalCode: address.pincode, country: address.country, isDefault: address.isDefault, ...getLocationPayload(address) };
    if (editingId) {
      try { setSavingEdit(true); await API.put(`/auth/address/${editingId}`, payload); toast.success("Address updated"); setAddressModalOpen(false); setEditingId(null); setSelectedAddressId(editingId); setUseNewAddress(false); await fetchAddresses(); }
      catch (err) { toast.error(err.response?.data?.message || "Update failed"); }
      finally { setSavingEdit(false); } return;
    }
    setUseNewAddress(true); setSelectedAddressId(null); setAddressModalOpen(false); toast.success("Address added for this order");
  };

  const handleSendOtp = async () => {
    const emailTrim = customerEmail.trim().toLowerCase();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) { setEmailError("Enter valid email"); toast.error("Enter valid email"); return; }
    try { setSendingOtp(true); setEmailError(""); const { data } = await API.post("/email-verification/send-otp", { email: emailTrim }); if (data?.alreadyVerified) { toast.success("Email already verified"); setOtpVerified(true); setOtpSent(true); return; } toast.success("OTP sent"); setOtpSent(true); setResendTimer(60); }
    catch (err) { toast.error(err.response?.data?.message || "Failed to send OTP"); }
    finally { setSendingOtp(false); }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) { toast.error("Enter 6-digit OTP"); return; }
    try { setVerifyingOtp(true); const { data } = await API.post("/email-verification/verify-otp", { email: customerEmail.trim().toLowerCase(), otp }); toast.success(data?.alreadyVerified ? "Already verified" : "Email verified"); setOtpVerified(true); }
    catch (err) { toast.error(err.response?.data?.message || "Invalid OTP"); }
    finally { setVerifyingOtp(false); }
  };

  const getEffectiveAddress = () => { if (!useNewAddress && selectedAddressId) { return savedAddresses.find((a) => a._id === selectedAddressId) || emptyAddress; } return address; };
  const goToStep = (n) => { setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const goNext = () => {
    if (step === 1) {
      const trim = customerEmail.trim();
      if (!trim) { setEmailError("Required"); toast.error("Enter email"); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trim)) { setEmailError("Invalid"); toast.error("Invalid email"); return; }
      if (!otpVerified) { toast.error("Verify email with OTP"); return; }
      if (useNewAddress) { if (!validateAddress()) { toast.error("Complete address"); return; } }
      else if (!selectedAddressId) { toast.error("Select an address"); return; }
    }
    goToStep(Math.min(3, step + 1));
  };

  const total = useMemo(() => cart.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0), [cart]);
  const effectiveAddress = getEffectiveAddress();

  const buildShippingPayload = (addr) => ({
    fullName: addr.fullName, phone: addr.phone, addressLine1: addr.street, addressLine2: "", city: addr.city, state: addr.state, postalCode: addr.pincode, country: addr.country, isDefault: addr.isDefault, ...getLocationPayload(addr),
  });

  const handleRazorpayPayment = async (effectiveAddr) => {
    if (!window.Razorpay) { toast.error("Payment SDK not loaded"); setPlacing(false); return; }
    try {
      const required = ["fullName", "phone", "street", "city", "state", "pincode"];
      for (const f of required) { if (!String(effectiveAddr[f] || "").trim()) { toast.error(`Enter ${f}`); setPlacing(false); return; } }
      const { data } = await API.post("/payment/create-order");
      if (!data.success) throw new Error(data.message || "Unable to create payment");
      const razorpayOrder = data.razorpayOrder;
      const shippingAddress = buildShippingPayload(effectiveAddr);
      const emailTrim = customerEmail.trim().toLowerCase();
      if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) { setEmailError("Required"); toast.error("Enter valid email"); setPlacing(false); return; }
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID, amount: razorpayOrder.amount, currency: razorpayOrder.currency, name: "Kartify", description: "Order Payment", order_id: razorpayOrder.id,
        handler: async function (response) {
          try {
            const verifyResponse = await API.post("/payment/verify", { razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature, shippingAddress, customerEmail: emailTrim });
            if (verifyResponse.data?.success) { toast.success("Payment successful"); setAddress({ ...emptyAddress }); setStep(1); setCart([]); setUseNewAddress(false); setSelectedAddressId(null); await fetchAddresses(); navigate("/my-orders"); }
            else { toast.error(verifyResponse.data?.message || "Verification failed"); }
          } catch (err) { toast.error(err.response?.data?.message || "Verification failed"); }
          finally { setPlacing(false); }
        },
        prefill: { name: effectiveAddr.fullName, email: emailTrim, contact: effectiveAddr.phone },
        theme: { color: "#111827" },
        modal: { ondismiss: function () { toast.error("Payment cancelled"); setPlacing(false); } },
      };
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) { toast.error(err.response?.data?.message || err.message || "Unable to start payment"); setPlacing(false); }
  };

  const placeOrder = async () => {
    const effectiveAddr = getEffectiveAddress();
    if (paymentMethod === "UPI" || paymentMethod === "CARD") { setPlacing(true); await handleRazorpayPayment(effectiveAddr); return; }
    const codEmailTrim = customerEmail.trim().toLowerCase();
    if (!codEmailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(codEmailTrim)) { setEmailError("Required"); toast.error("Enter valid email"); setPlacing(false); return; }
    if (!otpVerified) { toast.error("Verify email"); setPlacing(false); return; }
    try { setPlacing(true); const { data } = await API.post("/order/create", { customerEmail: codEmailTrim, shippingAddress: buildShippingPayload(effectiveAddr), paymentMethod }); toast.success(data.message || "Order placed"); setAddress({ ...emptyAddress }); setStep(1); setCart([]); setUseNewAddress(false); setSelectedAddressId(null); await fetchAddresses(); navigate("/my-orders"); }
    catch (err) { toast.error(err.response?.data?.message || "Unable to place order"); }
    finally { setPlacing(false); }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#FAFAFA] pt-[64px]">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-6">
            <div className="flex items-center gap-2 text-[12px] text-gray-500"><span>Cart</span><ChevronRight className="h-3 w-3" /><span className="text-gray-900">Checkout</span></div>
            <h1 className="mt-2 text-[20px] font-semibold tracking-tight text-gray-900">Checkout</h1>
            <div className="mt-6 flex items-center gap-3">
              {[{ n: 1, label: "Address" }, { n: 2, label: "Payment" }, { n: 3, label: "Review" }].map((s, idx) => {
                const active = step === s.n; const done = step > s.n;
                return (
                  <React.Fragment key={s.n}>
                    <div className="flex items-center gap-2">
                      <div className={`grid h-7 w-7 place-items-center rounded-md border text-[12px] font-semibold ${done ? "border-gray-900 bg-gray-900 text-white" : active ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-500"}`}>{done ? <Check className="h-3.5 w-3.5" /> : s.n}</div>
                      <span className={`text-[13px] ${active || done ? "font-medium text-gray-900" : "text-gray-500"}`}>{s.label}</span>
                    </div>
                    {idx < 2 && <div className={`h-px w-10 ${step > s.n ? "bg-gray-900" : "bg-gray-200"}`} />}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-6 py-6">
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <div className="rounded-lg border border-gray-200 bg-white">
              {step === 1 && (
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-gray-900">Shipping Address</h2>
                    {!addressesLoading && <button onClick={handleStartAdd} className="inline-flex h-8 items-center gap-1 rounded-md bg-gray-900 px-3 text-xs font-medium text-white hover:bg-black"><Plus className="h-3.5 w-3.5" /> Add</button>}
                  </div>

                  {addressesLoading ? (
                    <div className="mt-4 space-y-2">{[1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-md bg-gray-50" />)}</div>
                  ) : (
                    <>
                      {savedAddresses.length > 0 && (
                        <div className="mt-4 space-y-2">
                          {savedAddresses.map((a) => {
                            const selected = !useNewAddress && selectedAddressId === a._id;
                            return (
                              <div key={a._id} onClick={() => { setSelectedAddressId(a._id); setUseNewAddress(false); }} className={`flex gap-3 rounded-md border p-4 text-left transition cursor-pointer ${selected ? "border-gray-900 bg-gray-50" : "border-gray-200 bg-white hover:border-gray-300"}`}>
                                <div className={`mt-0.5 grid h-4 w-4 place-items-center rounded-full border ${selected ? "border-gray-900 bg-gray-900" : "border-gray-300"}`}>{selected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}</div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2"><p className="text-[13px] font-medium text-gray-900">{a.fullName}</p>{a.isDefault && <span className="rounded bg-gray-900 px-1.5 py-0.5 text-[10px] font-medium text-white">Default</span>}</div>
                                  <p className="mt-1 text-[12px] leading-4 text-gray-600">{a.street}, {a.city}, {a.state} {a.pincode}</p>
                                  <p className="text-[11px] text-gray-500">{a.phone}</p>
                                </div>
                                <div className="flex gap-1">
                                  <button onClick={(e) => { e.stopPropagation(); handleStartEdit(a); }} className="grid h-7 w-7 place-items-center rounded-md border border-gray-200 hover:bg-gray-50"><Pencil className="h-3 w-3" /></button>
                                  <button onClick={(e) => { e.stopPropagation(); handleDeleteAddress(a._id); }} disabled={deletingId === a._id} className="grid h-7 w-7 place-items-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-3 w-3" /></button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {useNewAddress && address.fullName && (
                        <div className="mt-4 rounded-md border border-gray-900 bg-gray-50 p-4">
                          <div className="flex items-center justify-between"><p className="text-[13px] font-medium text-gray-900">New Address</p><button onClick={() => setAddressModalOpen(true)} className="text-[11px] font-medium text-gray-700 underline">Edit</button></div>
                          <p className="mt-1 text-[12px] text-gray-600">{address.fullName}, {address.street}, {address.city} {address.pincode}</p>
                        </div>
                      )}

                      {savedAddresses.length === 0 && !address.fullName && (
                        <div className="mt-6 rounded-md border border-dashed border-gray-300 bg-gray-50 py-8 text-center">
                          <MapPin className="mx-auto h-6 w-6 text-gray-400" />
                          <p className="mt-2 text-[13px] font-medium text-gray-900">No saved address</p>
                          <button onClick={handleStartAdd} className="mt-3 h-8 rounded-md bg-gray-900 px-4 text-xs font-medium text-white hover:bg-black">Add address</button>
                        </div>
                      )}

                      <div className="mt-6 rounded-md border border-gray-200 p-4">
                        <label className="mb-1.5 block text-[11px] font-medium text-gray-700">Business Email * {otpVerified && <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">Verified</span>}</label>
                        <div className="flex gap-2">
                          <input value={customerEmail} disabled={otpVerified} onChange={(e) => { if (otpVerified && e.target.value.trim().toLowerCase() !== customerEmail.trim().toLowerCase()) { setOtpVerified(false); setOtpSent(false); setOtp(""); } setCustomerEmail(e.target.value); if (emailError) setEmailError(""); }} placeholder="you@company.com" className={`h-10 flex-1 rounded-md border bg-white px-3 text-sm focus:outline-none focus:ring-1 ${emailError ? "border-red-300 focus:border-red-500 focus:ring-red-500" : "border-gray-300 focus:border-gray-900 focus:ring-gray-900"} disabled:bg-gray-50`} />
                          {!otpVerified ? <button onClick={handleSendOtp} disabled={sendingOtp || (resendTimer > 0)} className="h-10 rounded-md bg-gray-900 px-4 text-xs font-medium text-white hover:bg-black disabled:opacity-50">{sendingOtp ? "..." : resendTimer > 0 ? `${resendTimer}s` : otpSent ? "Resend" : "Send OTP"}</button> : <span className="grid h-10 place-items-center rounded-md border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-700">Verified</span>}
                        </div>
                        {emailError && <p className="mt-1 text-[11px] text-red-600">{emailError}</p>}
                        {otpSent && !otpVerified && (
                          <div className="mt-3 rounded-md bg-gray-50 p-3">
                            <div className="flex gap-2"><input value={otp} maxLength={6} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" className="h-10 flex-1 rounded-md border border-gray-300 bg-white px-3 text-center text-sm tracking-widest focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" /><button onClick={handleVerifyOtp} disabled={verifyingOtp || otp.length !== 6} className="h-10 rounded-md bg-gray-900 px-4 text-xs font-medium text-white hover:bg-black disabled:opacity-50">{verifyingOtp ? "..." : "Verify"}</button></div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="p-6">
                  <h2 className="text-[14px] font-semibold text-gray-900">Payment Method</h2>
                  <div className="mt-4 space-y-2">
                    {PAYMENT_METHODS.map((m) => {
                      const Icon = m.icon; const selected = paymentMethod === m.value;
                      return (
                        <label key={m.value} className={`flex cursor-pointer items-center gap-3 rounded-md border p-4 ${selected ? "border-gray-900 bg-gray-50" : "border-gray-200 bg-white hover:border-gray-300"}`}>
                          <input type="radio" checked={selected} onChange={() => setPaymentMethod(m.value)} className="sr-only" />
                          <div className={`grid h-9 w-9 place-items-center rounded-md border ${selected ? "bg-gray-900 text-white border-gray-900" : "bg-gray-50 text-gray-500 border-gray-200"}`}><Icon className="h-4 w-4" /></div>
                          <div className="flex-1"><p className="text-[13px] font-medium text-gray-900">{m.label}</p><p className="text-[11px] text-gray-500">{m.desc}</p></div>
                          <div className={`grid h-4 w-4 place-items-center rounded-full border ${selected ? "border-gray-900 bg-gray-900" : "border-gray-300"}`}>{selected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}</div>
                        </label>
                      );
                    })}
                  </div>
                  <div className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-3 text-[11px] leading-4 text-gray-600"><ShieldCheck className="mb-1 h-4 w-4" />All payments are secured and encrypted. GST invoice provided.</div>
                </div>
              )}

              {step === 3 && (
                <div className="p-6">
                  <h2 className="text-[14px] font-semibold text-gray-900">Review Order</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-gray-200 bg-gray-50 p-4"><p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Ship to</p><p className="mt-2 text-[13px] font-medium text-gray-900">{effectiveAddress.fullName}</p><p className="mt-1 text-[12px] leading-4 text-gray-600">{effectiveAddress.street}, {effectiveAddress.city}, {effectiveAddress.state} {effectiveAddress.pincode}<br />{effectiveAddress.phone}</p></div>
                    <div className="rounded-md border border-gray-200 bg-white p-4"><p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Payment</p><p className="mt-2 text-[13px] font-medium text-gray-900">{PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.label}</p><p className="mt-1 text-[11px] text-gray-500">{paymentMethod === "COD" ? "Cash on delivery" : "Razorpay Secure"}</p></div>
                  </div>
                  <div className="mt-4 divide-y divide-gray-100 rounded-md border border-gray-200">
                    {cart.map((i) => (<div key={i._id} className="flex items-center gap-3 p-3"><img src={i.images?.[0]?.url || "https://via.placeholder.com/100"} alt={i.name} className="h-12 w-12 rounded-md border border-gray-200 bg-gray-50 object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium text-gray-900">{i.name}</p><p className="text-[11px] text-gray-500">Qty {i.qty} × {formatPrice(i.price)}</p></div><p className="text-[13px] font-medium">{formatPrice(i.price * i.qty)}</p></div>))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-4">
                <button onClick={() => goToStep(Math.max(1, step - 1))} disabled={step === 1} className="inline-flex h-9 items-center gap-1 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium hover:bg-gray-50 disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Back</button>
                <button onClick={() => (step < 3 ? goNext() : placeOrder())} disabled={placing || (step === 3 && cart.length === 0) || cartLoading} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-gray-900 px-5 text-sm font-medium text-white hover:bg-black disabled:opacity-50">{placing ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />{paymentMethod === "COD" ? "Placing..." : "Opening..."}</> : step === 3 ? <>{paymentMethod === "COD" ? "Place Order" : "Pay Now"}<ChevronRight className="h-4 w-4" /></> : <>Continue<ChevronRight className="h-4 w-4" /></>}</button>
              </div>
            </div>

            <div className="space-y-3 lg:sticky lg:top-20">
              <div className="rounded-lg border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-5 py-3"><h2 className="text-[13px] font-semibold text-gray-900">Order Summary</h2><p className="text-[11px] text-gray-500">{cart.length} items</p></div>
                <div className="max-h-[300px] space-y-3 overflow-y-auto px-5 py-4">
                  {cartLoading ? <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-md bg-gray-50" />)}</div> : cartError ? <p className="rounded-md border border-red-200 bg-red-50 p-2 text-[12px] text-red-700">{cartError}</p> : cart.map((i) => (<div key={i._id} className="flex gap-3"><img src={i.images?.[0]?.url || "https://via.placeholder.com/100"} alt={i.name} className="h-10 w-10 rounded-md border border-gray-200 bg-gray-50 object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-[12px] font-medium text-gray-900">{i.name}</p><p className="text-[11px] text-gray-500">Qty {i.qty}</p></div><span className="text-[12px] font-medium">{formatPrice(i.price * i.qty)}</span></div>))}
                </div>
                <div className="border-t border-gray-200 bg-gray-50 px-5 py-4 text-[12px]">
                  <div className="flex justify-between py-1"><span className="text-gray-600">Subtotal</span><span className="font-medium text-gray-900">{formatPrice(total)}</span></div>
                  <div className="flex justify-between py-1"><span className="text-gray-600">Shipping</span><span className="font-medium text-emerald-700">Free</span></div>
                  <div className="my-2 h-px bg-gray-200" />
                  <div className="flex justify-between"><span className="text-[13px] font-semibold text-gray-900">Total</span><span className="text-[14px] font-semibold text-gray-900">{formatPrice(total)}</span></div>
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-gray-500"><Truck className="h-3.5 w-3.5" />Free delivery <ShieldCheck className="ml-2 h-3.5 w-3.5" />Secure</div>
                </div>
              </div>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500"><Package className="h-3.5 w-3.5" />Questions? <span className="font-medium underline">Contact support</span></div>
            </div>
          </div>
        </div>
      </main>

      <AddressModal open={addressModalOpen} onClose={closeAddressModal} address={address} setAddress={setAddress} errors={errors} setErrors={setErrors} onSave={handleSaveAddress} saving={savingEdit} isEdit={Boolean(editingId)} />
    </>
  );
};

export default Checkout;
