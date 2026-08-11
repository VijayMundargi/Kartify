import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Home,
  Loader2,
  LocateFixed,
  LockKeyhole,
  MapPin,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Trash2,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import Navbar from "../../../components/navbar/Navbar.jsx";
import API from "../../../api/axios.js";

const DEFAULT_MAP_CENTER = [12.9716, 77.5946];
const NOMINATIM_URL = "https://nominatim.openstreetmap.org";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 6;
const OTP_RESEND_SECONDS = 60;
const PLACEHOLDER_IMAGE = "https://via.placeholder.com/100?text=No+Image";

const emptyAddress = {
  fullName: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  isDefault: false,
  saveToAccount: false,
  latitude: null,
  longitude: null,
  formattedAddress: "",
};

const PAYMENT_METHODS = [
  {
    value: "COD",
    label: "Cash on delivery",
    description: "Pay when your order is delivered",
    icon: Wallet,
  },
  {
    value: "UPI",
    label: "UPI and wallets",
    description: "Google Pay, PhonePe, Paytm and more",
    icon: Smartphone,
  },
  {
    value: "CARD",
    label: "Credit or debit card",
    description: "Visa, Mastercard and RuPay",
    icon: CreditCard,
  },
];

const CHECKOUT_STEPS = [
  { number: 1, label: "Delivery", description: "Address and contact" },
  { number: 2, label: "Payment", description: "Select payment method" },
  { number: 3, label: "Review", description: "Confirm your order" },
];

const LOCATION_FIELDS = new Set([
  "street",
  "city",
  "state",
  "pincode",
  "country",
]);

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || fallback;

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const hasCoordinates = (value) =>
  toNullableNumber(value?.latitude) !== null &&
  toNullableNumber(value?.longitude) !== null;

const getProductPrice = (product, fallbackPrice = 0) => {
  const regularPrice = Number(product?.price ?? fallbackPrice ?? 0);
  const discountPrice = Number(product?.discountPrice || 0);
  return discountPrice > 0 && discountPrice < regularPrice
    ? discountPrice
    : regularPrice;
};

const addressToSearchText = (address) =>
  [
    address?.street,
    address?.city,
    address?.state,
    address?.pincode,
    address?.country,
  ]
    .filter(Boolean)
    .join(", ");

const getLocationPayload = (address) => {
  const latitude = toNullableNumber(address?.latitude);
  const longitude = toNullableNumber(address?.longitude);

  if (latitude === null || longitude === null) return {};

  return {
    latitude,
    longitude,
    location: {
      type: "Point",
      coordinates: [longitude, latitude],
    },
  };
};

const mapCartToItems = (cartDocument) =>
  (cartDocument?.items || [])
    .map((item) => {
      const product =
        item.product && typeof item.product === "object" ? item.product : null;
      const id = item._id || item.id || product?._id || item.product;

      return {
        _id: id,
        productId: product?._id || item.product,
        name: product?.name || item.name || "Product",
        price: getProductPrice(product, item.price),
        quantity: Number(item.quantity ?? item.qty ?? 1),
        images: product?.images || item.images || [],
        stock: Number(product?.stock ?? item.stock ?? 0),
      };
    })
    .filter((item) => item._id);

const mapSavedAddress = (document) => {
  const coordinates =
    document.location?.coordinates || document.coordinates || [];

  return {
    _id: document._id || document.id,
    fullName: document.fullName || "",
    phone: document.phone || "",
    street:
      document.addressLine1 || document.addressLine2 || document.street || "",
    city: document.city || "",
    state: document.state || "",
    pincode: document.postalCode || document.pincode || "",
    country: document.country || "India",
    isDefault: Boolean(document.isDefault),
    saveToAccount: true,
    latitude: toNullableNumber(
      document.latitude ?? document.lat ?? coordinates[1],
    ),
    longitude: toNullableNumber(
      document.longitude ?? document.lng ?? coordinates[0],
    ),
    formattedAddress: document.formattedAddress || "",
  };
};

const buildShippingPayload = (address) => ({
  fullName: address.fullName.trim(),
  phone: address.phone.trim(),
  addressLine1: address.street.trim(),
  addressLine2: "",
  city: address.city.trim(),
  state: address.state.trim(),
  postalCode: address.pincode.trim(),
  country: address.country.trim() || "India",
  isDefault: Boolean(address.isDefault),
  ...getLocationPayload(address),
});

const fetchNominatim = async (endpoint, params, signal) => {
  const url = new URL(`${NOMINATIM_URL}/${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString(), {
    signal,
    headers: {
      Accept: "application/json",
      "Accept-Language": "en-IN,en",
    },
  });

  if (!response.ok) throw new Error("Location service unavailable");
  return response.json();
};

const searchNominatim = (query, signal) =>
  fetchNominatim(
    "search",
    {
      q: query,
      format: "jsonv2",
      addressdetails: 1,
      limit: 5,
      countrycodes: "in",
      "accept-language": "en",
    },
    signal,
  );

const reverseNominatim = (latitude, longitude, signal) =>
  fetchNominatim(
    "reverse",
    {
      lat: latitude,
      lon: longitude,
      format: "jsonv2",
      addressdetails: 1,
      zoom: 18,
      "accept-language": "en",
    },
    signal,
  );

const mapNominatimResultToAddress = (result, currentAddress) => {
  const details = result?.address || {};
  const street = [
    details.house_number,
    details.road || details.pedestrian || details.footway || details.path,
    details.neighbourhood || details.suburb,
  ]
    .filter(Boolean)
    .join(", ");

  return {
    ...currentAddress,
    street: street || currentAddress.street || "",
    city:
      details.city ||
      details.town ||
      details.village ||
      details.municipality ||
      details.county ||
      currentAddress.city ||
      "",
    state:
      details.state ||
      details.state_district ||
      currentAddress.state ||
      "",
    pincode: details.postcode || currentAddress.pincode || "",
    country: details.country || currentAddress.country || "India",
    latitude: toNullableNumber(result?.lat) ?? currentAddress.latitude,
    longitude: toNullableNumber(result?.lon) ?? currentAddress.longitude,
    formattedAddress:
      result?.display_name || currentAddress.formattedAddress || "",
  };
};

const mapPinIcon = L.divIcon({
  className: "custom-marker",
  html: `<div style="width:28px;height:28px;background:#0f172a;border:2px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 4px 14px rgba(15,23,42,.35);display:flex;align-items:center;justify-content:center"><div style="width:6px;height:6px;background:white;border-radius:50%"></div></div>`,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
});

function Spinner({ dark = false, className = "h-4 w-4" }) {
  return (
    <Loader2
      className={`${className} animate-spin ${
        dark ? "text-slate-900" : "text-white"
      }`}
      aria-hidden="true"
    />
  );
}

function RecenterMap({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.5 });
  }, [map, center, zoom]);

  return null;
}

function AddressMap({ center, hasLocation }) {
  return (
    <div className="h-60 w-full overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={center}
        zoom={hasLocation ? 15 : 11}
        scrollWheelZoom={false}
        dragging={false}
        doubleClickZoom={false}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap contributors"
        />
        <RecenterMap center={center} zoom={hasLocation ? 15 : 11} />
        {hasLocation && <Marker position={center} icon={mapPinIcon} />}
      </MapContainer>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </div>
  );
}

function AddressModal({
  open,
  onClose,
  address,
  setAddress,
  errors,
  setErrors,
  onSave,
  saving,
  isEdit,
}) {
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
  const mapCenter = hasLocation
    ? [Number(address.latitude), Number(address.longitude)]
    : DEFAULT_MAP_CENTER;

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") return;
      const nodes = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!nodes?.length) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const frame = requestAnimationFrame(() => closeButtonRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
      reverseControllerRef.current?.abort();
    };
  }, [open, saving]);

  useEffect(() => {
    if (!open) return;
    skipSearchRef.current = true;
    setLocationQuery(
      address.formattedAddress || addressToSearchText(address),
    );
    setSearchResults([]);
    setGeocodeError("");
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return undefined;
    }

    const query = locationQuery.trim();
    if (query.length < 3) {
      setSearchResults([]);
      setSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchNominatim(query, controller.signal);
        if (!controller.signal.aborted) {
          setSearchResults(Array.isArray(results) ? results : []);
        }
      } catch (error) {
        if (error.name !== "AbortError") setSearchResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 600);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [locationQuery, open]);

  const inputClass = (field) =>
    `h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
      errors[field]
        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
        : "border-slate-300 hover:border-slate-400 focus:border-slate-900 focus:ring-slate-900/10"
    }`;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    const nextValue = type === "checkbox" ? checked : value;
    const isLocationField = LOCATION_FIELDS.has(name);

    setAddress((current) => ({
      ...current,
      [name]: nextValue,
      ...(isLocationField
        ? { latitude: null, longitude: null, formattedAddress: "" }
        : {}),
      ...(name === "saveToAccount" && !nextValue
        ? { isDefault: false }
        : {}),
    }));

    if (isLocationField) {
      setLocationQuery("");
      setSearchResults([]);
    }

    if (errors[name]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
    }
  };

  const handleSelectResult = (result) => {
    skipSearchRef.current = true;
    setAddress((current) => mapNominatimResultToAddress(result, current));
    setLocationQuery(result.display_name || "");
    setSearchResults([]);
    setGeocodeError("");
    setErrors((current) => {
      const next = { ...current };
      ["street", "city", "state", "pincode"].forEach(
        (field) => delete next[field],
      );
      return next;
    });
  };

  const handleCoordinatePick = async (latitude, longitude) => {
    const nextLatitude = toNullableNumber(latitude);
    const nextLongitude = toNullableNumber(longitude);
    if (nextLatitude === null || nextLongitude === null) return;

    reverseControllerRef.current?.abort();
    const controller = new AbortController();
    reverseControllerRef.current = controller;
    setReverseLoading(true);
    setGeocodeError("");
    setAddress((current) => ({
      ...current,
      latitude: nextLatitude,
      longitude: nextLongitude,
    }));

    try {
      const result = await reverseNominatim(
        nextLatitude,
        nextLongitude,
        controller.signal,
      );
      if (!controller.signal.aborted && result) {
        skipSearchRef.current = true;
        setAddress((current) =>
          mapNominatimResultToAddress(result, current),
        );
        setLocationQuery(result.display_name || "");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        setGeocodeError("We could not retrieve address details for this location.");
      }
    } finally {
      if (!controller.signal.aborted) setReverseLoading(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        handleCoordinatePick(
          position.coords.latitude,
          position.coords.longitude,
        );
      },
      (error) => {
        setLocating(false);
        toast.error(
          error.code === 1
            ? "Location permission was denied."
            : "Unable to retrieve your location.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        onClick={saving ? undefined : onClose}
        className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
        aria-label="Close address dialog"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-dialog-title"
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
      >
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Delivery details
            </p>
            <h3
              id="address-dialog-title"
              className="mt-1 text-base font-semibold text-slate-950"
            >
              {isEdit ? "Edit saved address" : "Add delivery address"}
            </h3>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={saving}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Find delivery location
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Search for an address or use your current location.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating || reverseLoading}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
              >
                {locating ? <Spinner /> : <LocateFixed className="h-3.5 w-3.5" />}
                {locating ? "Locating" : "Use current location"}
              </button>
            </div>

            <div className="relative mt-4">
              <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={locationQuery}
                onChange={(event) => setLocationQuery(event.target.value)}
                placeholder="Search area, street or pincode"
                className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
              />
              {(searching || reverseLoading) && (
                <Spinner
                  dark
                  className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                />
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                {searchResults.map((result, index) => (
                  <button
                    key={`${result.place_id}-${index}`}
                    type="button"
                    onClick={() => handleSelectResult(result)}
                    className="flex w-full items-start gap-2 border-b border-slate-100 px-3 py-3 text-left text-xs leading-5 text-slate-600 transition last:border-b-0 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {result.display_name}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4">
              {hasLocation ? (
                <AddressMap center={mapCenter} hasLocation />
              ) : (
                <div className="grid h-44 place-items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
                  <div>
                    <MapPin className="mx-auto h-5 w-5 text-slate-300" />
                    <p className="mt-2 text-xs font-medium text-slate-500">
                      Search for an address to preview its location
                    </p>
                  </div>
                </div>
              )}

              {hasLocation && (
                <p className="mt-2 text-[10px] text-slate-400">
                  Coordinates: {Number(address.latitude).toFixed(6)}, {" "}
                  {Number(address.longitude).toFixed(6)}
                </p>
              )}
              {geocodeError && (
                <p className="mt-2 text-[11px] text-amber-700">{geocodeError}</p>
              )}
            </div>
          </section>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Full name *" error={errors.fullName}>
              <input
                name="fullName"
                value={address.fullName}
                onChange={handleChange}
                className={inputClass("fullName")}
                placeholder="Full name"
                autoComplete="name"
              />
            </Field>

            <Field label="Phone number *" error={errors.phone}>
              <input
                name="phone"
                inputMode="numeric"
                maxLength={10}
                value={address.phone}
                onChange={(event) => {
                  event.target.value = event.target.value.replace(/\D/g, "");
                  handleChange(event);
                }}
                className={inputClass("phone")}
                placeholder="10-digit phone number"
                autoComplete="tel"
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label="Street address *" error={errors.street}>
                <textarea
                  name="street"
                  rows={3}
                  value={address.street}
                  onChange={handleChange}
                  className={`w-full resize-y rounded-lg border bg-white px-3.5 py-3 text-sm leading-5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                    errors.street
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                      : "border-slate-300 hover:border-slate-400 focus:border-slate-900 focus:ring-slate-900/10"
                  }`}
                  placeholder="House number, building, street and area"
                  autoComplete="street-address"
                />
              </Field>
            </div>

            <Field label="City *" error={errors.city}>
              <input
                name="city"
                value={address.city}
                onChange={handleChange}
                className={inputClass("city")}
                placeholder="Bengaluru"
                autoComplete="address-level2"
              />
            </Field>

            <Field label="State *" error={errors.state}>
              <input
                name="state"
                value={address.state}
                onChange={handleChange}
                className={inputClass("state")}
                placeholder="Karnataka"
                autoComplete="address-level1"
              />
            </Field>

            <Field label="Pincode *" error={errors.pincode}>
              <input
                name="pincode"
                inputMode="numeric"
                maxLength={6}
                value={address.pincode}
                onChange={(event) => {
                  event.target.value = event.target.value.replace(/\D/g, "");
                  handleChange(event);
                }}
                className={inputClass("pincode")}
                placeholder="560001"
                autoComplete="postal-code"
              />
            </Field>

            <Field label="Country">
              <input
                name="country"
                value={address.country}
                onChange={handleChange}
                className={inputClass("country")}
                autoComplete="country-name"
              />
            </Field>
          </div>

          {!isEdit && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  name="saveToAccount"
                  checked={address.saveToAccount}
                  onChange={handleChange}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span>
                  <span className="block text-xs font-semibold text-slate-900">
                    Save this address to my account
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">
                    Leave unchecked to use this address for this order only.
                  </span>
                </span>
              </label>

              {address.saveToAccount && (
                <label className="mt-3 flex cursor-pointer items-center gap-2 border-t border-slate-200 pt-3 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={address.isDefault}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  Make this my default delivery address
                </label>
              )}
            </div>
          )}

          {isEdit && (
            <label className="mt-5 flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                name="isDefault"
                checked={address.isDefault}
                onChange={handleChange}
                className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              Make this my default delivery address
            </label>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving || reverseLoading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? <Spinner /> : <Check className="h-4 w-4" />}
            {saving
              ? "Saving address"
              : isEdit
                ? "Save changes"
                : address.saveToAccount
                  ? "Save and use address"
                  : "Use for this order"}
          </button>
        </footer>
      </div>
    </div>
  );
}

function CheckoutStepper({ currentStep, onStepChange }) {
  return (
    <div className="mt-7 grid grid-cols-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      {CHECKOUT_STEPS.map((checkoutStep, index) => {
        const active = currentStep === checkoutStep.number;
        const complete = currentStep > checkoutStep.number;
        const canNavigate = checkoutStep.number < currentStep;

        return (
          <button
            key={checkoutStep.number}
            type="button"
            onClick={() => canNavigate && onStepChange(checkoutStep.number)}
            disabled={!canNavigate}
            className={`relative flex items-center gap-3 border-r border-slate-200 px-3 py-3 text-left last:border-r-0 sm:px-5 ${
              active ? "bg-white" : ""
            } ${canNavigate ? "cursor-pointer hover:bg-white" : "cursor-default"}`}
          >
            {index < CHECKOUT_STEPS.length - 1 && complete && (
              <span className="absolute -right-px top-0 h-full w-px bg-slate-900" />
            )}
            <span
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-xs font-semibold transition ${
                active || complete
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              {complete ? <Check className="h-4 w-4" /> : checkoutStep.number}
            </span>
            <span className="hidden min-w-0 sm:block">
              <span
                className={`block text-xs font-semibold ${
                  active || complete ? "text-slate-900" : "text-slate-400"
                }`}
              >
                {checkoutStep.label}
              </span>
              <span className="mt-0.5 block truncate text-[10px] text-slate-400">
                {checkoutStep.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function AddressCard({
  address,
  selected,
  deleting,
  onSelect,
  onEdit,
  onDelete,
}) {
  return (
    <article
      onClick={onSelect}
      className={`group cursor-pointer rounded-xl border p-4 transition ${
        selected
          ? "border-slate-900 bg-slate-50 shadow-sm ring-1 ring-slate-900"
          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
            selected
              ? "border-slate-900 bg-slate-900"
              : "border-slate-300 bg-white"
          }`}
        >
          {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-950">
              {address.fullName}
            </p>
            {address.isDefault && (
              <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white">
                Default
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-5 text-slate-600">
            {address.street}, {address.city}, {address.state} {address.pincode}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{address.phone}</p>
        </div>

        <div className="flex shrink-0 gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
            }}
            className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            aria-label="Edit address"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            disabled={deleting}
            className="grid h-8 w-8 place-items-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-50"
            aria-label="Delete address"
          >
            {deleting ? (
              <Spinner dark className="h-3.5 w-3.5" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [address, setAddress] = useState({ ...emptyAddress });
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState("");
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [customerEmail, setCustomerEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [razorpayReady, setRazorpayReady] = useState(
    () => Boolean(window.Razorpay),
  );

  useEffect(() => {
    if (window.Razorpay) {
      setRazorpayReady(true);
      return undefined;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    const handleLoad = () => setRazorpayReady(true);
    const handleError = () => setRazorpayReady(false);

    if (existingScript) {
      existingScript.addEventListener("load", handleLoad);
      existingScript.addEventListener("error", handleError);
      return () => {
        existingScript.removeEventListener("load", handleLoad);
        existingScript.removeEventListener("error", handleError);
      };
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.addEventListener("load", handleLoad);
    script.addEventListener("error", handleError);
    document.body.appendChild(script);

    return () => {
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };
  }, []);

  const fetchCart = useCallback(async () => {
    try {
      setCartLoading(true);
      setCartError("");
      const { data } = await API.get("/cart");
      setCart(mapCartToItems(data.cart));
    } catch (error) {
      setCartError(getErrorMessage(error, "Unable to load your cart."));
      if (error?.response?.status === 401) navigate("/login", { replace: true });
    } finally {
      setCartLoading(false);
    }
  }, [navigate]);

  const fetchAddresses = useCallback(async () => {
    try {
      setAddressesLoading(true);
      const { data } = await API.get("/auth/me");
      const mapped = (data.user?.addresses || []).map(mapSavedAddress);
      setSavedAddresses(mapped);

      if (mapped.length > 0) {
        const defaultAddress =
          mapped.find((saved) => saved.isDefault) || mapped[0];
        setSelectedAddressId((current) =>
          current && mapped.some((saved) => saved._id === current)
            ? current
            : defaultAddress._id,
        );
        setUseNewAddress(false);
      } else {
        setSelectedAddressId(null);
        setUseNewAddress(true);
      }

      if (data.user?.email) {
        setCustomerEmail((current) => current || data.user.email);
      }
      if (data.user?.emailVerified) {
        setOtpVerified(true);
        setOtpSent(true);
      }
    } catch (error) {
      setUseNewAddress(true);
      if (error?.response?.status === 401) navigate("/login", { replace: true });
    } finally {
      setAddressesLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchCart();
    fetchAddresses();

    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (user?.email) setCustomerEmail(user.email);
      if (user?.emailVerified) {
        setOtpVerified(true);
        setOtpSent(true);
      }
    } catch {
      // Ignore invalid local storage data. Server data remains authoritative.
    }
  }, [fetchCart, fetchAddresses]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const timer = window.setTimeout(
      () => setResendTimer((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendTimer]);

  const validateAddress = () => {
    const requiredFields = [
      "fullName",
      "phone",
      "street",
      "city",
      "state",
      "pincode",
    ];
    const nextErrors = {};

    requiredFields.forEach((field) => {
      if (!String(address[field] || "").trim()) nextErrors[field] = "Required";
    });

    if (address.phone && !/^\d{10}$/.test(String(address.phone).trim())) {
      nextErrors.phone = "Enter a valid 10-digit phone number";
    }
    if (address.pincode && !/^\d{6}$/.test(String(address.pincode).trim())) {
      nextErrors.pincode = "Enter a valid 6-digit pincode";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm("Delete this saved address?")) return;

    try {
      setDeletingId(id);
      await API.delete(`/auth/address/${id}`);
      if (selectedAddressId === id) setSelectedAddressId(null);
      if (editingId === id) {
        setEditingId(null);
        setAddressModalOpen(false);
      }
      await fetchAddresses();
      toast.success("Address deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to delete the address."));
    } finally {
      setDeletingId(null);
    }
  };

  const handleStartEdit = (savedAddress) => {
    setEditingId(savedAddress._id);
    setAddress({ ...savedAddress, saveToAccount: true });
    setErrors({});
    setAddressModalOpen(true);
  };

  const handleStartAdd = () => {
    setEditingId(null);
    setAddress({ ...emptyAddress });
    setErrors({});
    setAddressModalOpen(true);
  };

  const closeAddressModal = useCallback(() => {
    if (savingAddress) return;
    setErrors({});
    setAddressModalOpen(false);
    setEditingId(null);
  }, [savingAddress]);

  const handleSaveAddress = async () => {
    if (!validateAddress()) {
      toast.error("Complete all required address fields.");
      return;
    }

    const payload = buildShippingPayload(address);

    try {
      setSavingAddress(true);

      if (editingId) {
        await API.put(`/auth/address/${editingId}`, payload);
        setSelectedAddressId(editingId);
        setUseNewAddress(false);
        await fetchAddresses();
        toast.success("Address updated.");
      } else if (address.saveToAccount) {
        const { data } = await API.post("/auth/address", payload);
        const createdId = data.address?._id || data.user?.addresses?.at(-1)?._id;
        await fetchAddresses();
        if (createdId) setSelectedAddressId(createdId);
        setUseNewAddress(false);
        toast.success("Address saved to your account.");
      } else {
        setSelectedAddressId(null);
        setUseNewAddress(true);
        toast.success("Address will be used for this order only.");
      }

      setAddressModalOpen(false);
      setEditingId(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the address."));
    } finally {
      setSavingAddress(false);
    }
  };

  const resetOtpVerification = () => {
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setResendTimer(0);
  };

  const handleSendOtp = async () => {
    const email = customerEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      setEmailError("Enter a valid email address");
      toast.error("Enter a valid email address.");
      return;
    }

    try {
      setSendingOtp(true);
      setEmailError("");
      const { data } = await API.post("/email-verification/send-otp", {
        email,
      });

      if (data?.alreadyVerified) {
        setOtpVerified(true);
        setOtpSent(true);
        toast.success("Email is already verified.");
        return;
      }

      setOtp("");
      setOtpSent(true);
      setResendTimer(OTP_RESEND_SECONDS);
      toast.success("Verification code sent.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to send the verification code."));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== OTP_LENGTH) {
      toast.error("Enter the complete six-digit code.");
      return;
    }

    try {
      setVerifyingOtp(true);
      const { data } = await API.post("/email-verification/verify-otp", {
        email: customerEmail.trim().toLowerCase(),
        otp,
      });
      setOtpVerified(true);
      toast.success(
        data?.alreadyVerified ? "Email is already verified." : "Email verified.",
      );
    } catch (error) {
      toast.error(getErrorMessage(error, "The code is invalid or has expired."));
    } finally {
      setVerifyingOtp(false);
    }
  };

  const effectiveAddress = useMemo(() => {
    if (!useNewAddress && selectedAddressId) {
      return (
        savedAddresses.find((saved) => saved._id === selectedAddressId) ||
        emptyAddress
      );
    }
    return address;
  }, [useNewAddress, selectedAddressId, savedAddresses, address]);

  const total = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.quantity),
        0,
      ),
    [cart],
  );

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity), 0),
    [cart],
  );

  const goToStep = (nextStep) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNext = () => {
    if (step === 1) {
      const email = customerEmail.trim().toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        setEmailError("Enter a valid email address");
        toast.error("Enter a valid email address.");
        return;
      }
      if (!otpVerified) {
        toast.error("Verify your email before continuing.");
        return;
      }
      if (useNewAddress) {
        if (!validateAddress()) {
          toast.error("Complete your delivery address.");
          return;
        }
      } else if (!selectedAddressId) {
        toast.error("Select a delivery address.");
        return;
      }
    }

    goToStep(Math.min(3, step + 1));
  };

  const completeSuccessfulOrder = async () => {
    setAddress({ ...emptyAddress });
    setStep(1);
    setCart([]);
    setUseNewAddress(false);
    setSelectedAddressId(null);
    window.dispatchEvent(new Event("cart-updated"));
    await fetchAddresses();
    navigate("/my-orders", { replace: true });
  };

  const handleRazorpayPayment = async () => {
    if (!window.Razorpay || !razorpayReady) {
      toast.error("The payment service is still loading. Try again shortly.");
      setPlacing(false);
      return;
    }

    try {
      const { data } = await API.post("/payment/create-order");
      if (!data.success) throw new Error(data.message || "Unable to create payment");

      const razorpayOrder = data.razorpayOrder;
      const shippingAddress = buildShippingPayload(effectiveAddress);
      const email = customerEmail.trim().toLowerCase();

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Kartify",
        description: "Order payment",
        order_id: razorpayOrder.id,
        handler: async (response) => {
          try {
            const verification = await API.post("/payment/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              shippingAddress,
              customerEmail: email,
            });

            if (verification.data?.success) {
              toast.success("Payment successful. Your order is confirmed.");
              await completeSuccessfulOrder();
            } else {
              toast.error(verification.data?.message || "Payment verification failed.");
            }
          } catch (error) {
            toast.error(getErrorMessage(error, "Payment verification failed."));
          } finally {
            setPlacing(false);
          }
        },
        prefill: {
          name: effectiveAddress.fullName,
          email,
          contact: effectiveAddress.phone,
        },
        theme: { color: "#0f172a" },
        modal: {
          ondismiss: () => {
            toast.error("Payment cancelled.");
            setPlacing(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      toast.error(
        getErrorMessage(error, error.message || "Unable to start payment."),
      );
      setPlacing(false);
    }
  };

  const placeOrder = async () => {
    if (cart.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    const email = customerEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      setEmailError("Enter a valid email address");
      toast.error("Enter a valid email address.");
      return;
    }
    if (!otpVerified) {
      toast.error("Verify your email before placing the order.");
      return;
    }

    if (["UPI", "CARD"].includes(paymentMethod)) {
      setPlacing(true);
      await handleRazorpayPayment();
      return;
    }

    try {
      setPlacing(true);
      const { data } = await API.post("/order/create", {
        customerEmail: email,
        shippingAddress: buildShippingPayload(effectiveAddress),
        paymentMethod,
      });
      toast.success(data.message || "Order placed successfully.");
      await completeSuccessfulOrder();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to place your order."));
    } finally {
      setPlacing(false);
    }
  };

  const activePayment = PAYMENT_METHODS.find(
    (method) => method.value === paymentMethod,
  );

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-slate-50 pt-16">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <button type="button" onClick={() => navigate("/cart")} className="hover:text-slate-700">
                Cart
              </button>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-slate-700">Checkout</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                  Secure checkout
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Complete your delivery and payment details.
                </p>
              </div>
              <div className="hidden items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 sm:flex">
                <LockKeyhole className="h-4 w-4" />
                Protected checkout
              </div>
            </div>

            <CheckoutStepper currentStep={step} onStepChange={goToStep} />
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
          {cartLoading ? (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
              <div className="h-[520px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <div className="h-[420px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
            </div>
          ) : cartError ? (
            <div className="rounded-2xl border border-red-200 bg-white px-6 py-14 text-center shadow-sm">
              <p className="text-sm font-semibold text-red-800">Checkout unavailable</p>
              <p className="mt-1 text-xs text-red-600">{cartError}</p>
              <button type="button" onClick={fetchCart} className="mt-4 h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white">
                Try again
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
              <ShoppingBag className="mx-auto h-8 w-8 text-slate-300" />
              <h2 className="mt-4 text-lg font-semibold text-slate-950">Your cart is empty</h2>
              <p className="mt-1 text-sm text-slate-500">Add products before starting checkout.</p>
              <button type="button" onClick={() => navigate("/shop")} className="mt-5 h-10 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white">
                Browse products
              </button>
            </div>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {step === 1 && (
                  <div className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Step 1 of 3</p>
                        <h2 className="mt-1 text-base font-semibold text-slate-950">Delivery information</h2>
                        <p className="mt-1 text-xs text-slate-500">Choose where we should deliver your order.</p>
                      </div>
                      {!addressesLoading && (
                        <button type="button" onClick={handleStartAdd} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800">
                          <Plus className="h-3.5 w-3.5" />
                          Add address
                        </button>
                      )}
                    </div>

                    {addressesLoading ? (
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        {[1, 2].map((item) => <div key={item} className="h-32 animate-pulse rounded-xl bg-slate-100" />)}
                      </div>
                    ) : (
                      <>
                        {savedAddresses.length > 0 && (
                          <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            {savedAddresses.map((savedAddress) => (
                              <AddressCard
                                key={savedAddress._id}
                                address={savedAddress}
                                selected={!useNewAddress && selectedAddressId === savedAddress._id}
                                deleting={deletingId === savedAddress._id}
                                onSelect={() => {
                                  setSelectedAddressId(savedAddress._id);
                                  setUseNewAddress(false);
                                }}
                                onEdit={() => handleStartEdit(savedAddress)}
                                onDelete={() => handleDeleteAddress(savedAddress._id)}
                              />
                            ))}
                          </div>
                        )}

                        {useNewAddress && address.fullName && (
                          <div className="mt-5 rounded-xl border border-slate-900 bg-slate-50 p-4 ring-1 ring-slate-900">
                            <div className="flex items-start gap-3">
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-900 text-white">
                                <Home className="h-4 w-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold text-slate-950">{address.fullName}</p>
                                  <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
                                    {address.saveToAccount ? "Saved to account" : "This order only"}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-5 text-slate-600">
                                  {address.street}, {address.city}, {address.state} {address.pincode}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-400">{address.phone}</p>
                              </div>
                              <button type="button" onClick={() => setAddressModalOpen(true)} className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                                Edit
                              </button>
                            </div>
                          </div>
                        )}

                        {savedAddresses.length === 0 && !address.fullName && (
                          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-10 text-center">
                            <MapPin className="mx-auto h-6 w-6 text-slate-300" />
                            <p className="mt-3 text-sm font-semibold text-slate-900">No delivery address</p>
                            <p className="mt-1 text-xs text-slate-500">Add an address to continue with checkout.</p>
                            <button type="button" onClick={handleStartAdd} className="mt-4 h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white">
                              Add delivery address
                            </button>
                          </div>
                        )}
                      </>
                    )}

                    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
                          <BadgeCheck className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-semibold text-slate-900">Order contact email</p>
                            {otpVerified && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                <Check className="h-3 w-3" /> Verified
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-5 text-slate-500">Order confirmation and invoice will be sent to this email.</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <input
                          value={customerEmail}
                          disabled={otpVerified}
                          onChange={(event) => {
                            setCustomerEmail(event.target.value);
                            if (emailError) setEmailError("");
                          }}
                          type="email"
                          placeholder="you@company.com"
                          className={`h-11 min-w-0 flex-1 rounded-lg border bg-white px-3.5 text-sm shadow-sm outline-none transition disabled:bg-slate-100 ${
                            emailError
                              ? "border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
                              : "border-slate-300 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
                          }`}
                        />

                        {otpVerified ? (
                          <button type="button" onClick={resetOtpVerification} className="h-11 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                            Use another email
                          </button>
                        ) : (
                          <button type="button" onClick={handleSendOtp} disabled={sendingOtp || resendTimer > 0} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50">
                            {sendingOtp && <Spinner />}
                            {sendingOtp
                              ? "Sending"
                              : resendTimer > 0
                                ? `Resend in ${resendTimer}s`
                                : otpSent
                                  ? "Resend code"
                                  : "Send code"}
                          </button>
                        )}
                      </div>
                      {emailError && <p className="mt-1 text-[11px] text-red-600">{emailError}</p>}

                      {otpSent && !otpVerified && (
                        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row">
                          <input
                            value={otp}
                            maxLength={OTP_LENGTH}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            onChange={(event) =>
                              setOtp(event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))
                            }
                            placeholder="Enter 6-digit code"
                            className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-sm tracking-[0.3em] outline-none focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
                          />
                          <button type="button" onClick={handleVerifyOtp} disabled={verifyingOtp || otp.length !== OTP_LENGTH} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                            {verifyingOtp && <Spinner />}
                            Verify code
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="p-5 sm:p-6">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Step 2 of 3</p>
                    <h2 className="mt-1 text-base font-semibold text-slate-950">Payment method</h2>
                    <p className="mt-1 text-xs text-slate-500">Choose how you would like to pay for this order.</p>

                    <div className="mt-5 grid gap-3">
                      {PAYMENT_METHODS.map((method) => {
                        const Icon = method.icon;
                        const selected = paymentMethod === method.value;

                        return (
                          <label
                            key={method.value}
                            className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                              selected
                                ? "border-slate-900 bg-slate-50 shadow-sm ring-1 ring-slate-900"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                            }`}
                          >
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={selected}
                              onChange={() => setPaymentMethod(method.value)}
                              className="sr-only"
                            />
                            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${
                              selected
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-slate-200 bg-slate-50 text-slate-500"
                            }`}>
                              <Icon className="h-5 w-5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-slate-950">{method.label}</span>
                              <span className="mt-0.5 block text-xs text-slate-500">{method.description}</span>
                            </span>
                            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                              selected
                                ? "border-slate-900 bg-slate-900"
                                : "border-slate-300 bg-white"
                            }`}>
                              {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                      <div>
                        <p className="text-xs font-semibold text-emerald-900">Secure payment processing</p>
                        <p className="mt-1 text-[11px] leading-5 text-emerald-700">
                          Online payments are processed by Razorpay. Kartify does not store your card or UPI credentials.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="p-5 sm:p-6">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Step 3 of 3</p>
                    <h2 className="mt-1 text-base font-semibold text-slate-950">Review and confirm</h2>
                    <p className="mt-1 text-xs text-slate-500">Confirm your delivery, payment, and product details.</p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Deliver to</p>
                          <button type="button" onClick={() => goToStep(1)} className="text-[11px] font-semibold text-slate-600 hover:text-slate-950">Change</button>
                        </div>
                        <p className="mt-3 text-sm font-semibold text-slate-950">{effectiveAddress.fullName}</p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          {effectiveAddress.street}, {effectiveAddress.city}, {effectiveAddress.state} {effectiveAddress.pincode}
                          <br />{effectiveAddress.phone}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Payment</p>
                          <button type="button" onClick={() => goToStep(2)} className="text-[11px] font-semibold text-slate-600 hover:text-slate-950">Change</button>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          {activePayment && (
                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-white">
                              {React.createElement(activePayment.icon, { className: "h-4 w-4" })}
                            </span>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-950">{activePayment?.label}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {paymentMethod === "COD" ? "Payment collected on delivery" : "Processed securely by Razorpay"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <p className="text-xs font-semibold text-slate-900">Products in this order</p>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {cart.map((item) => (
                          <div key={item._id} className="flex items-center gap-3 p-4">
                            <img
                              src={item.images?.[0]?.url || PLACEHOLDER_IMAGE}
                              alt={item.name}
                              className="h-14 w-14 rounded-lg border border-slate-200 bg-slate-50 object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                              <p className="mt-0.5 text-[11px] text-slate-500">Qty {item.quantity} × {formatPrice(item.price)}</p>
                            </div>
                            <p className="text-sm font-semibold text-slate-950">{formatPrice(item.price * item.quantity)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => goToStep(Math.max(1, step - 1))}
                    disabled={step === 1 || placing}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => (step < 3 ? goNext() : placeOrder())}
                    disabled={placing || cart.length === 0}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
                  >
                    {placing ? (
                      <>
                        <Spinner />
                        {paymentMethod === "COD" ? "Placing order" : "Opening payment"}
                      </>
                    ) : step === 3 ? (
                      <>
                        {paymentMethod === "COD" ? "Place order" : `Pay ${formatPrice(total)}`}
                        <ChevronRight className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Continue
                        <ChevronRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </footer>
              </section>

              <aside className="space-y-4 lg:sticky lg:top-20">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <header className="border-b border-slate-200 bg-slate-950 px-5 py-5 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Purchase overview</p>
                        <h2 className="mt-1 text-base font-semibold">Order summary</h2>
                      </div>
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/10">
                        <Package className="h-4 w-4" />
                      </span>
                    </div>
                  </header>

                  <div className="max-h-72 space-y-4 overflow-y-auto px-5 py-5">
                    {cart.map((item) => (
                      <div key={item._id} className="flex gap-3">
                        <img
                          src={item.images?.[0]?.url || PLACEHOLDER_IMAGE}
                          alt={item.name}
                          className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-900">{item.name}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">Quantity {item.quantity}</p>
                        </div>
                        <span className="text-xs font-semibold text-slate-900">{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-xs">
                    <div className="flex justify-between py-1.5 text-slate-500">
                      <span>Subtotal ({itemCount} items)</span>
                      <span className="font-semibold text-slate-900">{formatPrice(total)}</span>
                    </div>
                    <div className="flex justify-between py-1.5 text-slate-500">
                      <span>Shipping</span>
                      <span className="font-semibold text-emerald-700">Free</span>
                    </div>
                    <div className="flex justify-between py-1.5 text-slate-500">
                      <span>Taxes</span>
                      <span>Included where applicable</span>
                    </div>
                    <div className="my-3 h-px bg-slate-200" />
                    <div className="flex items-end justify-between">
                      <span className="text-sm font-semibold text-slate-950">Total payable</span>
                      <span className="text-xl font-semibold tracking-tight text-slate-950">{formatPrice(total)}</span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  {[
                    [ShieldCheck, "Secure checkout", "Protected order and payment flow"],
                    [ReceiptText, "Invoice included", "Sent to your verified email"],
                    [Truck, "Order tracking", "Track progress from your account"],
                  ].map(([Icon, title, description]) => (
                    <div key={title} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-800">{title}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>

      <AddressModal
        open={addressModalOpen}
        onClose={closeAddressModal}
        address={address}
        setAddress={setAddress}
        errors={errors}
        setErrors={setErrors}
        onSave={handleSaveAddress}
        saving={savingAddress}
        isEdit={Boolean(editingId)}
      />
    </>
  );
}
