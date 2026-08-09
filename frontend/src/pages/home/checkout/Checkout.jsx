import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import API from "../../../api/axios.js";

import {
  MapPin,
  CreditCard,
  Smartphone,
  Wallet,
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
  ShoppingBag,
  Home,
  LocateFixed,
} from "lucide-react";

import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_MAP_CENTER = [12.9716, 77.5946];

const NOMINATIM_URL =
  "https://nominatim.openstreetmap.org";

const emptyAddress = {
  fullName: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  isDefault: false,

  // Optional location data
  latitude: null,
  longitude: null,
  formattedAddress: "",
};

const PAYMENT_METHODS = [
  {
    value: "COD",
    label: "Cash on Delivery",
    desc: "Pay when delivered",
    icon: Wallet,
  },
  {
    value: "UPI",
    label: "UPI",
    desc: "GPay, PhonePe, Paytm",
    icon: Smartphone,
  },
  {
    value: "CARD",
    label: "Credit / Debit Card",
    desc: "Visa, Mastercard, Rupay",
    icon: CreditCard,
  },
];

const LOCATION_FIELDS = new Set([
  "street",
  "city",
  "state",
  "pincode",
  "country",
]);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const hasCoordinates = (value) => {
  return (
    toNullableNumber(value?.latitude) !== null &&
    toNullableNumber(value?.longitude) !== null
  );
};

const formatPrice = (value) => {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
};

const addressToSearchText = (address) => {
  return [
    address?.street,
    address?.city,
    address?.state,
    address?.pincode,
    address?.country,
  ]
    .filter(Boolean)
    .join(", ");
};

const getLocationPayload = (address) => {
  const latitude = toNullableNumber(address?.latitude);
  const longitude = toNullableNumber(address?.longitude);

  // Location is optional.
  if (latitude === null || longitude === null) {
    return {};
  }

  return {
    latitude,
    longitude,

    // GeoJSON format: [longitude, latitude]
    location: {
      type: "Point",
      coordinates: [longitude, latitude],
    },
  };
};

const mapCartToItems = (cartDoc) => {
  return (cartDoc?.items || []).map((item) => {
    const product =
      typeof item.product === "object"
        ? item.product
        : null;

    return {
      _id:
        item._id ||
        item.id ||
        product?._id ||
        item.product,

      name: product?.name || item.name || "Product",
      price: Number(product?.price ?? item.price ?? 0),
      qty: Number(item.quantity ?? item.qty ?? 1),
      images: product?.images || item.images || [],
    };
  });
};

const mapSavedAddress = (doc) => {
  const coordinates =
    doc.location?.coordinates ||
    doc.coordinates ||
    [];

  const latitude = toNullableNumber(
    doc.latitude ??
      doc.lat ??
      coordinates[1]
  );

  const longitude = toNullableNumber(
    doc.longitude ??
      doc.lng ??
      coordinates[0]
  );

  return {
    _id: doc._id || doc.id,

    fullName: doc.fullName || "",
    phone: doc.phone || "",
    street: doc.addressLine1 || "",
    city: doc.city || "",
    state: doc.state || "",
    pincode: doc.postalCode || "",
    country: doc.country || "India",
    isDefault: Boolean(doc.isDefault),

    latitude,
    longitude,
    formattedAddress: doc.formattedAddress || "",
  };
};

/* -------------------------------------------------------------------------- */
/* Nominatim API Helpers                                                       */
/* -------------------------------------------------------------------------- */

const fetchNominatim = async (
  endpoint,
  params,
  signal
) => {
  const url = new URL(
    `${NOMINATIM_URL}/${endpoint}`
  );

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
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

  if (!response.ok) {
    throw new Error("Location service unavailable");
  }

  return response.json();
};

const searchNominatim = (query, signal) => {
  return fetchNominatim(
    "search",
    {
      q: query,
      format: "jsonv2",
      addressdetails: 1,
      limit: 5,
      countrycodes: "in",
      "accept-language": "en",
    },
    signal
  );
};

const reverseNominatim = (
  latitude,
  longitude,
  signal
) => {
  return fetchNominatim(
    "reverse",
    {
      lat: latitude,
      lon: longitude,
      format: "jsonv2",
      addressdetails: 1,
      zoom: 18,
      "accept-language": "en",
    },
    signal
  );
};

const mapNominatimResultToAddress = (
  result,
  currentAddress
) => {
  const resultAddress = result?.address || {};

  const street = [
    resultAddress.house_number,
    resultAddress.road ||
      resultAddress.pedestrian ||
      resultAddress.footway ||
      resultAddress.path,
    resultAddress.neighbourhood ||
      resultAddress.suburb,
  ]
    .filter(Boolean)
    .join(", ");

  const city =
    resultAddress.city ||
    resultAddress.town ||
    resultAddress.village ||
    resultAddress.municipality ||
    resultAddress.county ||
    "";

  const state =
    resultAddress.state ||
    resultAddress.state_district ||
    "";

  const pincode = resultAddress.postcode || "";

  const country =
    resultAddress.country ||
    currentAddress.country ||
    "India";

  return {
    ...currentAddress,

    street: street || currentAddress.street || "",
    city: city || currentAddress.city || "",
    state: state || currentAddress.state || "",
    pincode: pincode || currentAddress.pincode || "",
    country,

    latitude:
      toNullableNumber(result?.lat) ??
      currentAddress.latitude,

    longitude:
      toNullableNumber(result?.lon) ??
      currentAddress.longitude,

    formattedAddress:
      result?.display_name ||
      currentAddress.formattedAddress ||
      "",
  };
};

/* -------------------------------------------------------------------------- */
/* Read-only Leaflet Map                                                      */
/* -------------------------------------------------------------------------- */

const mapPinIcon = L.divIcon({
  className: "custom-location-marker",
  html: `
    <div style="
      width: 32px;
      height: 32px;
      background: #171717;
      border: 3px solid white;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        width: 8px;
        height: 8px;
        background: white;
        border-radius: 50%;
      "></div>
    </div>
  `,
  iconSize: [32, 42],
  iconAnchor: [16, 42],
});

/**
 * Recenter the map on the specified coordinates and zoom level.
 * @param {[number, number]} center - The map center as a latitude and longitude pair.
 * @param {number} zoom - The zoom level to apply.
 */
function RecenterMap({ center, zoom }) {
  const map = useMap();

  const latitude = center[0];
  const longitude = center[1];

  useEffect(() => {
    map.flyTo(
      [latitude, longitude],
      zoom,
      {
        duration: 0.6,
      }
    );
  }, [map, latitude, longitude, zoom]);

  return null;
}

/**
 * Render a non-interactive OpenStreetMap preview centered on an address location.
 * @param {{ center: [number, number], hasLocation: boolean }} props - Map center coordinates and whether to display a location marker.
 */
function AddressMap({ center, hasLocation }) {
  return (
    <div className="w-full h-[260px] rounded-2xl overflow-hidden border border-neutral-200">
      <MapContainer
        center={center}
        zoom={hasLocation ? 16 : 11}
        scrollWheelZoom={false}
        dragging={false}
        doubleClickZoom={false}
        touchZoom={false}
        keyboard={false}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterMap
          center={center}
          zoom={hasLocation ? 16 : 11}
        />

        {hasLocation && (
          <Marker
            position={center}
            icon={mapPinIcon}
          />
        )}
      </MapContainer>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Address Modal                                                               */
/**
 * Provides a modal for adding or editing a delivery address with optional location search and geolocation.
 * @param {Object} props - Address modal properties.
 * @param {boolean} props.open - Whether the modal is visible.
 * @param {Function} props.onClose - Closes the modal.
 * @param {Object} props.address - Address values being edited.
 * @param {Function} props.setAddress - Updates the address values.
 * @param {Object} props.errors - Validation errors keyed by address field.
 * @param {Function} props.setErrors - Updates validation errors.
 * @param {Function} props.onSave - Saves the address.
 * @param {boolean} props.saving - Whether the address is being saved.
 * @param {boolean} props.isEdit - Whether the modal is editing an existing address.
 * @returns {JSX.Element|null} The address modal when open, otherwise `null`.
 */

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
  const [locationQuery, setLocationQuery] =
    useState("");

  const [searchResults, setSearchResults] =
    useState([]);

  const [searching, setSearching] =
    useState(false);

  const [reverseLoading, setReverseLoading] =
    useState(false);

  const [locating, setLocating] =
    useState(false);

  const [geocodeError, setGeocodeError] =
    useState("");

  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const reverseControllerRef = useRef(null);
  const skipSearchRef = useRef(false);
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  const hasLocation = hasCoordinates(address);

  const mapCenter = hasLocation
    ? [
        Number(address.latitude),
        Number(address.longitude),
      ]
    : DEFAULT_MAP_CENTER;

  /*
   * Modal keyboard and scroll handling
   */
  useEffect(() => {
    if (!open) return;

    const previousOverflow =
      document.body.style.overflow;

    const previousPaddingRight =
      document.body.style.paddingRight;

    const previousFocusedElement =
      document.activeElement;

    const scrollbarWidth =
      window.innerWidth -
      document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements =
        dialogRef.current?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];

      const lastElement =
        focusableElements[
          focusableElements.length - 1
        ];

      if (
        event.shiftKey &&
        document.activeElement === firstElement
      ) {
        event.preventDefault();
        lastElement.focus();
      }

      if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    const animationFrame =
      window.requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });

    return () => {
      window.cancelAnimationFrame(animationFrame);

      document.body.style.overflow =
        previousOverflow;

      document.body.style.paddingRight =
        previousPaddingRight;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      previousFocusedElement?.focus?.();
    };
  }, [open]);

  /*
   * Set initial search value when modal opens
   */
  useEffect(() => {
    if (!open) return;

    skipSearchRef.current = true;

    setLocationQuery(
      address.formattedAddress ||
        addressToSearchText(address)
    );

    setSearchResults([]);
    setGeocodeError("");
  }, [open]);

  /*
   * Debounced Nominatim autocomplete
   */
  useEffect(() => {
    if (!open) return;

    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    const query = locationQuery.trim();

    if (query.length < 3) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let controller;

    const timeout = window.setTimeout(
      async () => {
        controller = new AbortController();
        setSearching(true);

        try {
          const results = await searchNominatim(
            query,
            controller.signal
          );

          if (!controller.signal.aborted) {
            setSearchResults(
              Array.isArray(results) ? results : []
            );
          }
        } catch (error) {
          if (error.name !== "AbortError") {
            setSearchResults([]);
          }
        } finally {
          if (!controller.signal.aborted) {
            setSearching(false);
          }
        }
      },
      700
    );

    return () => {
      window.clearTimeout(timeout);
      controller?.abort();
    };
  }, [locationQuery, open]);

  const inputClass = (field) => {
    return `w-full h-11 px-4 bg-white border rounded-xl text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-4 transition ${
      errors[field]
        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
        : "border-neutral-200 focus:border-neutral-900 focus:ring-neutral-900/5"
    }`;
  };

  /*
   * Regular address input changes
   */
  const handleChange = (event) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    const nextValue =
      type === "checkbox" ? checked : value;

    const isLocationField =
      LOCATION_FIELDS.has(name);

    setAddress((previousAddress) => ({
      ...previousAddress,
      [name]: nextValue,

      // Clear old coordinates when the user manually edits
      // the address so stale coordinates are not submitted.
      ...(isLocationField
        ? {
            latitude: null,
            longitude: null,
            formattedAddress: "",
          }
        : {}),
    }));

    if (isLocationField) {
      setLocationQuery("");
      setSearchResults([]);
    }

    if (errors[name]) {
      setErrors((previousErrors) => {
        const nextErrors = {
          ...previousErrors,
        };

        delete nextErrors[name];

        return nextErrors;
      });
    }
  };

  /*
   * Select Nominatim result
   */
  const handleSelectSearchResult = (result) => {
    skipSearchRef.current = true;

    const nextAddress =
      mapNominatimResultToAddress(
        result,
        address
      );

    setAddress(nextAddress);

    setLocationQuery(
      result.display_name || ""
    );

    setSearchResults([]);
    setGeocodeError("");

    setErrors((previousErrors) => {
      const nextErrors = {
        ...previousErrors,
      };

      [
        "street",
        "city",
        "state",
        "pincode",
      ].forEach((field) => {
        delete nextErrors[field];
      });

      return nextErrors;
    });
  };

  /*
   * Reverse geocode current GPS location
   */
  const handleCoordinatePick = async (
    latitude,
    longitude
  ) => {
    const nextLatitude = toNullableNumber(latitude);
    const nextLongitude = toNullableNumber(longitude);

    if (
      nextLatitude === null ||
      nextLongitude === null
    ) {
      return;
    }

    reverseControllerRef.current?.abort();

    const controller = new AbortController();

    reverseControllerRef.current = controller;

    setGeocodeError("");
    setReverseLoading(true);

    setAddress((previousAddress) => ({
      ...previousAddress,
      latitude: nextLatitude,
      longitude: nextLongitude,
    }));

    try {
      const result = await reverseNominatim(
        nextLatitude,
        nextLongitude,
        controller.signal
      );

      if (controller.signal.aborted) return;

      if (result) {
        skipSearchRef.current = true;

        setAddress((previousAddress) =>
          mapNominatimResultToAddress(
            result,
            previousAddress
          )
        );

        setLocationQuery(
          result.display_name || ""
        );

        setErrors((previousErrors) => {
          const nextErrors = {
            ...previousErrors,
          };

          [
            "street",
            "city",
            "state",
            "pincode",
          ].forEach((field) => {
            delete nextErrors[field];
          });

          return nextErrors;
        });
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        setGeocodeError(
          "Location found, but address details could not be fetched. Please check the fields manually."
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setReverseLoading(false);
      }
    }
  };

  /*
   * Optional current location button
   */
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error(
        "Location services are not supported by this browser"
      );
      return;
    }

    setLocating(true);
    setGeocodeError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);

        handleCoordinatePick(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      (error) => {
        setLocating(false);

        if (error.code === 1) {
          toast.error(
            "Location permission was denied"
          );
        } else if (error.code === 2) {
          toast.error(
            "Unable to determine your location"
          );
        } else {
          toast.error(
            "Location request timed out"
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close address modal"
        onClick={onClose}
        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] cursor-default"
      />

      {/* Modal */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-modal-title"
        className="relative w-full sm:max-w-[680px] bg-white sm:rounded-[24px] rounded-t-[24px] max-h-[94vh] flex flex-col shadow-2xl animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-neutral-100 shrink-0">
          <div>
            <h3
              id="address-modal-title"
              className="text-lg font-bold text-neutral-900"
            >
              {isEdit
                ? "Edit Address"
                : "Add New Address"}
            </h3>

            <p className="text-xs text-neutral-500 mt-0.5">
              {isEdit
                ? "Update your saved address"
                : "Add a delivery address"}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-neutral-100 grid place-items-center hover:bg-neutral-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 px-6 sm:px-8 py-6">
          {/* Optional location search */}
          <div className="mb-7">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div>
                <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Find delivery location
                </h4>

                <p className="text-xs text-neutral-500 mt-1">
                  Search an address or optionally use your current location.
                </p>
              </div>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating || reverseLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-neutral-900 text-white text-xs font-semibold hover:bg-black disabled:opacity-50 transition whitespace-nowrap"
              >
                {locating ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}

                {locating
                  ? "Locating..."
                  : "Use current location"}
              </button>
            </div>

            {/* Search */}
            <div className="relative z-30 mt-3">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />

              <input
                type="search"
                value={locationQuery}
                onChange={(event) =>
                  setLocationQuery(
                    event.target.value
                  )
                }
                placeholder="Search house, street, area or pincode"
                className="w-full h-12 pl-11 pr-11 bg-white border border-neutral-200 rounded-xl text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5"
              />

              {locationQuery && (
                <button
                  type="button"
                  onClick={() => {
                    skipSearchRef.current = true;
                    setLocationQuery("");
                    setSearchResults([]);
                  }}
                  aria-label="Clear location search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full grid place-items-center hover:bg-neutral-100"
                >
                  <X className="w-4 h-4 text-neutral-500" />
                </button>
              )}

              {searching && (
                <div className="absolute right-11 top-1/2 -translate-y-1/2">
                  <span className="w-4 h-4 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin block" />
                </div>
              )}

              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-neutral-200 rounded-2xl shadow-xl overflow-hidden">
                  {searchResults.map(
                    (result, index) => (
                      <button
                        type="button"
                        key={`${result.place_id}-${index}`}
                        onClick={() =>
                          handleSelectSearchResult(
                            result
                          )
                        }
                        className="w-full text-left px-4 py-3 hover:bg-neutral-50 border-b last:border-b-0 border-neutral-100 transition"
                      >
                        <div className="flex gap-3">
                          <MapPin className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />

                          <span className="text-sm text-neutral-700 leading-5">
                            {result.display_name}
                          </span>
                        </div>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Read-only map preview */}
            <div className="mt-3 relative z-0">
              {hasLocation ? (
                <AddressMap
                  center={mapCenter}
                  hasLocation={hasLocation}
                />
              ) : (
                <div className="h-[260px] rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 flex flex-col items-center justify-center text-center px-6">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-neutral-200 grid place-items-center">
                    <MapPin className="w-5 h-5 text-neutral-400" />
                  </div>

                  <p className="text-sm font-medium text-neutral-700 mt-3">
                    Location preview
                  </p>

                  <p className="text-xs text-neutral-500 mt-1 max-w-xs">
                    Select an address suggestion or use your current location to preview it here.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 mt-2">
                <p className="text-[11px] text-neutral-500">
                  © OpenStreetMap contributors
                </p>

                {hasLocation ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <Check className="w-3.5 h-3.5" />
                    Location found
                  </span>
                ) : (
                  <span className="text-[11px] text-neutral-500">
                    Optional
                  </span>
                )}
              </div>

              {hasLocation && (
                <p className="text-[11px] text-neutral-500 mt-1">
                  Coordinates:{" "}
                  {Number(address.latitude).toFixed(6)},{" "}
                  {Number(address.longitude).toFixed(6)}
                </p>
              )}

              {reverseLoading && (
                <p className="text-xs text-neutral-500 mt-2">
                  Fetching address details...
                </p>
              )}

              {geocodeError && (
                <p className="text-xs text-amber-600 mt-2">
                  {geocodeError}
                </p>
              )}
            </div>
          </div>

          {/* Address fields */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Full Name *
              </label>

              <input
                name="fullName"
                placeholder="John Doe"
                value={address.fullName}
                onChange={handleChange}
                className={inputClass("fullName")}
              />

              {errors.fullName && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Phone *
              </label>

              <input
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit number"
                value={address.phone}
                onChange={handleChange}
                className={inputClass("phone")}
              />

              {errors.phone && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Street Address *
              </label>

              <textarea
                name="street"
                placeholder="House no, building, street, area"
                value={address.street}
                onChange={handleChange}
                rows={3}
                className={`w-full px-4 py-3 bg-white border rounded-xl text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-4 resize-none transition ${
                  errors.street
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                    : "border-neutral-200 focus:border-neutral-900 focus:ring-neutral-900/5"
                }`}
              />

              {errors.street && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.street}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                City *
              </label>

              <input
                name="city"
                placeholder="Bengaluru"
                value={address.city}
                onChange={handleChange}
                className={inputClass("city")}
              />

              {errors.city && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.city}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                State *
              </label>

              <input
                name="state"
                placeholder="Karnataka"
                value={address.state}
                onChange={handleChange}
                className={inputClass("state")}
              />

              {errors.state && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.state}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Pincode *
              </label>

              <input
                name="pincode"
                type="tel"
                inputMode="numeric"
                maxLength={6}
                placeholder="560001"
                value={address.pincode}
                onChange={handleChange}
                className={inputClass("pincode")}
              />

              {errors.pincode && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.pincode}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                Country
              </label>

              <input
                name="country"
                value={address.country}
                onChange={handleChange}
                className="w-full h-11 px-4 bg-neutral-50 border border-neutral-200 rounded-xl text-sm"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer mt-1">
              <input
                type="checkbox"
                name="isDefault"
                checked={address.isDefault}
                onChange={handleChange}
                className="w-4 h-4 rounded border-neutral-300"
              />

              <span className="text-sm font-medium text-neutral-700">
                Save as default address
              </span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-5 border-t border-neutral-100 flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-full border border-neutral-200 font-medium text-sm hover:bg-neutral-50 transition"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saving || reverseLoading}
            className="flex-1 h-11 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black disabled:opacity-60 flex items-center justify-center gap-2 transition"
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}

            {saving
              ? "Saving..."
              : isEdit
              ? "Save Changes"
              : "Add Address"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Checkout Component                                                          */
/* -------------------------------------------------------------------------- */

const Checkout = () => {
  const [step, setStep] = useState(1);

  const [address, setAddress] = useState({
    ...emptyAddress,
  });

  const [paymentMethod, setPaymentMethod] =
    useState("COD");

  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);

  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState(null);

  const [savedAddresses, setSavedAddresses] =
    useState([]);

  const [addressesLoading, setAddressesLoading] =
    useState(true);

  const [selectedAddressId, setSelectedAddressId] =
    useState(null);

  const [useNewAddress, setUseNewAddress] =
    useState(false);

  const [deletingId, setDeletingId] =
    useState(null);

  const [addressModalOpen, setAddressModalOpen] =
    useState(false);

  const [editingId, setEditingId] =
    useState(null);

  const [savingEdit, setSavingEdit] =
    useState(false);

  /* ------------------------------------------------------------------------ */
  /* Fetch cart                                                               */
  /* ------------------------------------------------------------------------ */

  const fetchCart = async () => {
    try {
      setCartLoading(true);
      setCartError(null);

      const { data } = await API.get("/cart");

      setCart(mapCartToItems(data.cart));
    } catch (error) {
      setCartError(
        error.response?.data?.message ||
          "Unable to load cart"
      );
    } finally {
      setCartLoading(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Fetch addresses                                                          */
  /* ------------------------------------------------------------------------ */

  const fetchAddresses = async () => {
    try {
      setAddressesLoading(true);

      const { data } = await API.get("/auth/me");

      const mappedAddresses = (
        data.user?.addresses || []
      ).map(mapSavedAddress);

      setSavedAddresses(mappedAddresses);

      if (mappedAddresses.length > 0) {
        const defaultAddress =
          mappedAddresses.find(
            (item) => item.isDefault
          ) || mappedAddresses[0];

        setSelectedAddressId((previousId) => {
          const previousStillExists =
            previousId &&
            mappedAddresses.some(
              (item) => item._id === previousId
            );

          return previousStillExists
            ? previousId
            : defaultAddress._id;
        });

        setUseNewAddress(false);
      } else {
        setSelectedAddressId(null);
        setUseNewAddress(true);
      }
    } catch (error) {
      setUseNewAddress(true);
    } finally {
      setAddressesLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
    fetchAddresses();
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Address actions                                                          */
  /* ------------------------------------------------------------------------ */

  const handleDeleteAddress = async (id) => {
    try {
      setDeletingId(id);

      await API.delete(`/auth/address/${id}`);

      toast.success("Address deleted");

      if (selectedAddressId === id) {
        setSelectedAddressId(null);
      }

      if (editingId === id) {
        setEditingId(null);
        setAddressModalOpen(false);
      }

      await fetchAddresses();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to delete address"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleStartEdit = (savedAddress) => {
    setEditingId(savedAddress._id);

    setAddress({
      fullName: savedAddress.fullName,
      phone: savedAddress.phone,
      street: savedAddress.street,
      city: savedAddress.city,
      state: savedAddress.state,
      pincode: savedAddress.pincode,
      country: savedAddress.country,
      isDefault: savedAddress.isDefault,

      latitude: savedAddress.latitude,
      longitude: savedAddress.longitude,
      formattedAddress:
        savedAddress.formattedAddress || "",
    });

    setErrors({});
    setAddressModalOpen(true);
  };

  const handleStartAdd = () => {
    setEditingId(null);
    setSelectedAddressId(null);
    setUseNewAddress(true);

    setAddress({
      ...emptyAddress,
    });

    setErrors({});
    setAddressModalOpen(true);
  };

  const closeAddressModal = () => {
    setErrors({});
    setAddressModalOpen(false);
    setEditingId(null);
  };

  /* ------------------------------------------------------------------------ */
  /* Validation                                                                */
  /* ------------------------------------------------------------------------ */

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
      const value = String(
        address[field] || ""
      ).trim();

      if (!value) {
        nextErrors[field] = "Required";
      }
    });

    const phone = String(
      address.phone || ""
    ).trim();

    const pincode = String(
      address.pincode || ""
    ).trim();

    if (phone && !/^\d{10}$/.test(phone)) {
      nextErrors.phone =
        "Enter a valid 10-digit phone number";
    }

    if (pincode && !/^\d{6}$/.test(pincode)) {
      nextErrors.pincode =
        "Enter a valid 6-digit pincode";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  /* ------------------------------------------------------------------------ */
  /* Save address                                                             */
  /* ------------------------------------------------------------------------ */

  const handleSaveAddress = async () => {
    if (!validateAddress()) {
      toast.error(
        "Please complete the required address fields"
      );
      return;
    }

    const addressPayload = {
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.street,
      addressLine2: "",
      city: address.city,
      state: address.state,
      postalCode: address.pincode,
      country: address.country,
      isDefault: address.isDefault,

      // Optional coordinates
      ...getLocationPayload(address),
    };

    if (editingId) {
      try {
        setSavingEdit(true);

        await API.put(
          `/auth/address/${editingId}`,
          addressPayload
        );

        toast.success("Address updated");

        setAddressModalOpen(false);
        setEditingId(null);
        setErrors({});

        setSelectedAddressId(editingId);
        setUseNewAddress(false);

        await fetchAddresses();
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            "Unable to update address"
        );
      } finally {
        setSavingEdit(false);
      }

      return;
    }

    // New address is used for this order.
    setUseNewAddress(true);
    setSelectedAddressId(null);
    setAddressModalOpen(false);
    setErrors({});

    toast.success("Address added for this order");
  };

  /* ------------------------------------------------------------------------ */
  /* Effective address                                                        */
  /* ------------------------------------------------------------------------ */

  const getEffectiveAddress = () => {
    if (!useNewAddress && selectedAddressId) {
      return (
        savedAddresses.find(
          (item) => item._id === selectedAddressId
        ) || emptyAddress
      );
    }

    return address;
  };

  /* ------------------------------------------------------------------------ */
  /* Step navigation                                                           */
  /* ------------------------------------------------------------------------ */

  const goToStep = (nextStep) => {
    setStep(nextStep);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const goNext = () => {
    if (step === 1) {
      if (useNewAddress) {
        if (!validateAddress()) {
          toast.error(
            "Please complete the required address fields"
          );
          return;
        }
      } else if (!selectedAddressId) {
        toast.error(
          "Please select an address or add a new one"
        );
        return;
      }
    }

    goToStep(Math.min(3, step + 1));
  };

  /* ------------------------------------------------------------------------ */
  /* Place order                                                               */
  /* ------------------------------------------------------------------------ */

  const placeOrder = async () => {
    const effectiveAddress =
      getEffectiveAddress();

    try {
      setPlacing(true);

      const { data } = await API.post(
        "/order/create",
        {
          shippingAddress: {
            fullName: effectiveAddress.fullName,
            phone: effectiveAddress.phone,
            addressLine1: effectiveAddress.street,
            addressLine2: "",
            city: effectiveAddress.city,
            state: effectiveAddress.state,
            postalCode: effectiveAddress.pincode,
            country: effectiveAddress.country,
            isDefault: effectiveAddress.isDefault,

            // Optional location data
            ...getLocationPayload(effectiveAddress),
          },

          paymentMethod,
        }
      );

      toast.success(
        data.message || "Order placed successfully!"
      );

      setAddress({
        ...emptyAddress,
      });

      setStep(1);
      setCart([]);
      setUseNewAddress(false);
      setSelectedAddressId(null);

      await fetchAddresses();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to place order"
      );
    } finally {
      setPlacing(false);
    }
  };

  const total = useMemo(() => {
    return cart.reduce(
      (sum, item) =>
        sum +
        Number(item.price || 0) *
          Number(item.qty || 0),
      0
    );
  }, [cart]);

  const effectiveAddress =
    getEffectiveAddress();

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FCFCF9] pt-[72px]">
        {/* Header */}
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-7">
            <h1 className="text-[30px] font-bold tracking-tight text-neutral-900 leading-none">
              Checkout
            </h1>

            <p className="text-sm text-neutral-500 mt-1.5">
              Complete your order in 3 simple steps
            </p>

            {/* Steps */}
            <div className="mt-8 flex items-center gap-2 sm:gap-4">
              {[
                {
                  n: 1,
                  label: "Shipping",
                },
                {
                  n: 2,
                  label: "Payment",
                },
                {
                  n: 3,
                  label: "Review",
                },
              ].map((stepItem, index) => {
                const active = step === stepItem.n;
                const done = step > stepItem.n;

                return (
                  <React.Fragment key={stepItem.n}>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div
                        className={`w-9 h-9 rounded-full grid place-items-center border-2 text-sm font-bold transition ${
                          done
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : active
                            ? "bg-neutral-900 border-neutral-900 text-white shadow-lg"
                            : "bg-white border-neutral-200 text-neutral-400"
                        }`}
                      >
                        {done ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          stepItem.n
                        )}
                      </div>

                      <div className="hidden sm:block">
                        <div
                          className={`text-sm font-semibold leading-none ${
                            active || done
                              ? "text-neutral-900"
                              : "text-neutral-400"
                          }`}
                        >
                          {stepItem.label}
                        </div>

                        <div className="text-xs text-neutral-500">
                          {stepItem.n === 1
                            ? "Where to deliver"
                            : stepItem.n === 2
                            ? "How to pay"
                            : "Confirm order"}
                        </div>
                      </div>

                      <span
                        className={`sm:hidden text-sm font-semibold ${
                          active
                            ? "text-neutral-900"
                            : done
                            ? "text-emerald-600"
                            : "text-neutral-400"
                        }`}
                      >
                        {stepItem.label}
                      </span>
                    </div>

                    {index < 2 && (
                      <div
                        className={`flex-1 h-[2px] rounded-full transition ${
                          step > stepItem.n
                            ? "bg-emerald-500"
                            : "bg-neutral-200"
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-6 py-8">
          <div className="grid lg:grid-cols-[1.65fr_0.9fr] gap-6 items-start">
            {/* Main checkout card */}
            <div className="bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
              {/* Step 1 */}
              {step === 1 && (
                <div className="p-6 sm:p-8">
                  <div className="flex items-center justify-between mb-6 gap-4">
                    <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-neutral-900 text-white grid place-items-center">
                        <Home className="w-4 h-4" />
                      </span>
                      Shipping Details
                    </h2>

                    {!addressesLoading && (
                      <button
                        type="button"
                        onClick={handleStartAdd}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-neutral-900 text-white text-sm font-medium hover:bg-black transition"
                      >
                        <Plus className="w-4 h-4" />
                        Add Address
                      </button>
                    )}
                  </div>

                  {addressesLoading ? (
                    <div className="space-y-3">
                      {[1, 2].map((item) => (
                        <div
                          key={item}
                          className="h-28 rounded-2xl bg-neutral-50 border border-neutral-200 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : (
                    <>
                      {savedAddresses.length > 0 && (
                        <div className="space-y-3">
                          {savedAddresses.map(
                            (savedAddress) => {
                              const selected =
                                !useNewAddress &&
                                selectedAddressId ===
                                  savedAddress._id;

                              return (
                                <div
                                  key={savedAddress._id}
                                  role="radio"
                                  aria-checked={selected}
                                  tabIndex={0}
                                  onClick={() => {
                                    setSelectedAddressId(
                                      savedAddress._id
                                    );
                                    setUseNewAddress(false);
                                  }}
                                  onKeyDown={(event) => {
                                    if (
                                      event.key ===
                                        "Enter" ||
                                      event.key === " "
                                    ) {
                                      event.preventDefault();

                                      setSelectedAddressId(
                                        savedAddress._id
                                      );
                                      setUseNewAddress(false);
                                    }
                                  }}
                                  className={`relative flex gap-4 p-5 rounded-2xl border-2 cursor-pointer transition focus:outline-none focus:ring-2 focus:ring-neutral-900 ${
                                    selected
                                      ? "border-neutral-900 bg-neutral-50"
                                      : "border-neutral-200 bg-white hover:border-neutral-300"
                                  }`}
                                >
                                  <div
                                    className={`w-5 h-5 rounded-full border-2 grid place-items-center shrink-0 mt-0.5 ${
                                      selected
                                        ? "border-neutral-900 bg-neutral-900"
                                        : "border-neutral-300 bg-white"
                                    }`}
                                  >
                                    {selected && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="font-semibold text-neutral-900 text-sm">
                                        {
                                          savedAddress.fullName
                                        }
                                      </p>

                                      {savedAddress.isDefault && (
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-neutral-900 text-white">
                                          Default
                                        </span>
                                      )}

                                      {selected && (
                                        <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                          Selected
                                        </span>
                                      )}
                                    </div>

                                    <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
                                      {savedAddress.street},{" "}
                                      {savedAddress.city},{" "}
                                      {savedAddress.state}{" "}
                                      {savedAddress.pincode}
                                    </p>

                                    <p className="text-sm text-neutral-500">
                                      {savedAddress.country}{" "}
                                      •{" "}
                                      {savedAddress.phone}
                                    </p>

                                    <div className="mt-2">
                                      {hasCoordinates(
                                        savedAddress
                                      ) ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                                          <Check className="w-3 h-3" />
                                          Location data available
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                                          <MapPin className="w-3 h-3" />
                                          Address only
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0 self-start">
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleStartEdit(
                                          savedAddress
                                        );
                                      }}
                                      aria-label="Edit address"
                                      className="w-8 h-8 rounded-full bg-white border border-neutral-200 grid place-items-center hover:border-neutral-900 transition"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleDeleteAddress(
                                          savedAddress._id
                                        );
                                      }}
                                      disabled={
                                        deletingId ===
                                        savedAddress._id
                                      }
                                      aria-label="Delete address"
                                      className="w-8 h-8 rounded-full bg-white border border-red-200 text-red-600 grid place-items-center hover:bg-red-50 transition disabled:opacity-50"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            }
                          )}
                        </div>
                      )}

                      {/* New address preview */}
                      {useNewAddress &&
                        address.fullName && (
                          <div className="mt-4 p-5 rounded-2xl border-2 border-neutral-900 bg-neutral-50">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="w-5 h-5 rounded-full bg-neutral-900 grid place-items-center">
                                <Check className="w-3 h-3 text-white" />
                              </span>

                              <p className="font-semibold text-neutral-900 text-sm">
                                New Address — for this order
                              </p>

                              <button
                                type="button"
                                onClick={() =>
                                  setAddressModalOpen(true)
                                }
                                className="ml-auto text-xs font-medium px-3 py-1 rounded-full bg-white border hover:border-neutral-900 transition"
                              >
                                Edit
                              </button>
                            </div>

                            <p className="text-sm text-neutral-600">
                              {address.fullName} •{" "}
                              {address.phone}
                              <br />
                              {address.street},{" "}
                              {address.city},{" "}
                              {address.state}{" "}
                              {address.pincode},{" "}
                              {address.country}
                            </p>

                            {hasCoordinates(address) && (
                              <p className="text-xs text-emerald-700 mt-2 flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                Location found automatically
                              </p>
                            )}
                          </div>
                        )}

                      {/* Empty state */}
                      {useNewAddress &&
                        !address.fullName &&
                        savedAddresses.length === 0 && (
                          <div className="text-center py-10 rounded-2xl border-2 border-dashed border-neutral-200 bg-neutral-50">
                            <div className="w-12 h-12 rounded-xl bg-white border grid place-items-center mx-auto">
                              <MapPin className="w-5 h-5 text-neutral-400" />
                            </div>

                            <p className="text-sm font-medium text-neutral-900 mt-3">
                              No saved addresses
                            </p>

                            <p className="text-xs text-neutral-500 mt-1">
                              Add a delivery address to continue
                            </p>

                            <button
                              type="button"
                              onClick={handleStartAdd}
                              className="mt-4 px-5 py-2 rounded-full bg-neutral-900 text-white text-sm font-medium hover:bg-black transition"
                            >
                              Add Address
                            </button>
                          </div>
                        )}

                      {/* New address controls */}
                      {savedAddresses.length > 0 &&
                        useNewAddress &&
                        !address.fullName && (
                          <div className="mt-4 p-4 rounded-2xl border border-neutral-200 bg-neutral-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-neutral-900">
                                Use a different address?
                              </p>

                              <p className="text-xs text-neutral-500 mt-1">
                                Add a new delivery address.
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={handleStartAdd}
                                className="text-sm font-semibold text-neutral-900"
                              >
                                Add new
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const defaultAddress =
                                    savedAddresses.find(
                                      (item) =>
                                        item.isDefault
                                    ) ||
                                    savedAddresses[0];

                                  setUseNewAddress(false);
                                  setSelectedAddressId(
                                    defaultAddress._id
                                  );
                                }}
                                className="text-sm font-medium text-neutral-500 hover:text-neutral-900"
                              >
                                Use saved
                              </button>
                            </div>
                          </div>
                        )}
                    </>
                  )}
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div className="p-6 sm:p-8">
                  <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2 mb-6">
                    <span className="w-8 h-8 rounded-xl bg-neutral-900 text-white grid place-items-center">
                      <Wallet className="w-4 h-4" />
                    </span>
                    Payment Method
                  </h2>

                  <div className="space-y-3">
                    {PAYMENT_METHODS.map((method) => {
                      const Icon = method.icon;
                      const selected =
                        paymentMethod === method.value;

                      return (
                        <label
                          key={method.value}
                          className={`flex items-center gap-4 p-5 rounded-2xl border-2 cursor-pointer transition ${
                            selected
                              ? "border-neutral-900 bg-neutral-50"
                              : "border-neutral-200 bg-white hover:border-neutral-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            checked={selected}
                            onChange={() =>
                              setPaymentMethod(
                                method.value
                              )
                            }
                            className="sr-only"
                          />

                          <div
                            className={`w-11 h-11 rounded-xl grid place-items-center border shrink-0 ${
                              selected
                                ? "bg-neutral-900 text-white border-neutral-900"
                                : "bg-neutral-50 text-neutral-600 border-neutral-200"
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>

                          <div className="flex-1">
                            <div className="font-semibold text-neutral-900 text-sm">
                              {method.label}
                            </div>

                            <div className="text-xs text-neutral-500">
                              {method.desc}
                            </div>
                          </div>

                          <div
                            className={`w-5 h-5 rounded-full border-2 grid place-items-center shrink-0 ${
                              selected
                                ? "border-neutral-900 bg-neutral-900"
                                : "border-neutral-300"
                            }`}
                          >
                            {selected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />

                    <p className="text-xs leading-relaxed text-emerald-800">
                      <b>100% Secure Payments.</b>{" "}
                      Your information is encrypted and never shared.
                      Cash on Delivery is available.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 3 */}
              {step === 3 && (
                <div className="p-6 sm:p-8">
                  <h2 className="text-lg font-bold text-neutral-900 mb-6">
                    Review Order
                  </h2>

                  <div className="grid sm:grid-cols-2 gap-4 mb-6">
                    <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200">
                      <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1.5 mb-2">
                        <MapPin className="w-3.5 h-3.5" />
                        Deliver to
                      </div>

                      <p className="font-semibold text-neutral-900 text-sm">
                        {effectiveAddress.fullName}
                      </p>

                      <p className="text-sm text-neutral-600 leading-relaxed mt-1">
                        {effectiveAddress.phone}
                        <br />
                        {effectiveAddress.street},{" "}
                        {effectiveAddress.city},{" "}
                        {effectiveAddress.state}{" "}
                        {effectiveAddress.pincode}
                        <br />
                        {effectiveAddress.country}
                      </p>

                      {hasCoordinates(
                        effectiveAddress
                      ) && (
                        <p className="text-xs text-emerald-700 mt-2 flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Location data included
                        </p>
                      )}
                    </div>

                    <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200">
                      <div className="text-xs font-semibold tracking-widest uppercase text-neutral-500 flex items-center gap-1.5 mb-2">
                        <CreditCard className="w-3.5 h-3.5" />
                        Payment
                      </div>

                      <p className="font-semibold text-neutral-900 text-sm">
                        {
                          PAYMENT_METHODS.find(
                            (method) =>
                              method.value ===
                              paymentMethod
                          )?.label
                        }
                      </p>

                      <p className="text-xs text-neutral-500 mt-1">
                        {paymentMethod === "COD"
                          ? "Pay with cash when delivered"
                          : "You will be redirected to secure payment"}
                      </p>

                      <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-white border">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Buyer protection
                      </div>
                    </div>
                  </div>

                  {cart.length === 0 ? (
                    <p className="text-sm text-neutral-500 py-8 text-center border-2 border-dashed rounded-2xl">
                      No products in cart.
                    </p>
                  ) : (
                    <div className="rounded-2xl border border-neutral-200 overflow-hidden divide-y">
                      {cart.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center gap-4 p-4"
                        >
                          <img
                            src={
                              item.images?.[0]?.url ||
                              "https://via.placeholder.com/100?text=No+Image"
                            }
                            alt={item.name}
                            className="w-14 h-14 rounded-xl border object-cover bg-neutral-50 shrink-0"
                          />

                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-neutral-900 text-sm truncate">
                              {item.name}
                            </p>

                            <p className="text-xs text-neutral-500">
                              Qty {item.qty} ×{" "}
                              {formatPrice(item.price)}
                            </p>
                          </div>

                          <p className="font-bold text-neutral-900 text-sm">
                            {formatPrice(
                              item.price * item.qty
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Footer buttons */}
              <div className="flex items-center justify-between gap-4 px-6 sm:px-8 py-5 bg-neutral-50 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() =>
                    goToStep(Math.max(1, step - 1))
                  }
                  disabled={step === 1}
                  className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full border border-neutral-200 bg-white font-medium text-sm disabled:opacity-40 hover:bg-neutral-50 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>

                <button
                  type="button"
                  onClick={() =>
                    step < 3
                      ? goNext()
                      : placeOrder()
                  }
                  disabled={
                    placing ||
                    (step === 3 &&
                      cart.length === 0) ||
                    cartLoading
                  }
                  className="inline-flex items-center gap-2 h-11 px-8 rounded-full bg-neutral-900 text-white font-semibold text-sm hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg"
                >
                  {placing ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Placing...
                    </>
                  ) : step === 3 ? (
                    <>
                      Place Order
                      <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      Continue
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Order summary */}
            <div className="lg:sticky lg:top-24 space-y-4">
              <div className="bg-white rounded-[24px] border border-neutral-200 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-neutral-100">
                  <h2 className="font-bold text-neutral-900 flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4" />
                    Order Summary
                  </h2>

                  <p className="text-xs text-neutral-500 mt-1">
                    {cart.length} items • Free delivery
                  </p>
                </div>

                <div className="px-6 py-5 space-y-4 max-h-[340px] overflow-y-auto">
                  {cartLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="flex gap-3 animate-pulse"
                        >
                          <div className="w-12 h-12 rounded-xl bg-neutral-100" />

                          <div className="flex-1 space-y-2">
                            <div className="h-3 bg-neutral-100 rounded w-3/4" />
                            <div className="h-3 bg-neutral-100 rounded w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : cartError ? (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                      {cartError}
                    </p>
                  ) : cart.length === 0 ? (
                    <p className="text-sm text-neutral-500 text-center py-6">
                      Your cart is empty
                    </p>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item._id}
                        className="flex gap-3"
                      >
                        <img
                          src={
                            item.images?.[0]?.url ||
                            "https://via.placeholder.com/100?text=No+Image"
                          }
                          alt={item.name}
                          className="w-12 h-12 rounded-xl border object-cover bg-neutral-50 shrink-0"
                        />

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-neutral-900 truncate">
                            {item.name}
                          </p>

                          <p className="text-xs text-neutral-500">
                            Qty {item.qty}
                          </p>
                        </div>

                        <span className="text-sm font-semibold text-neutral-900">
                          {formatPrice(
                            item.price * item.qty
                          )}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="px-6 py-5 bg-neutral-50 border-t border-neutral-200 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-500">
                      Subtotal
                    </span>

                    <span className="font-medium text-neutral-900">
                      {formatPrice(total)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-500">
                      Shipping
                    </span>

                    <span className="font-semibold text-emerald-600">
                      Free
                    </span>
                  </div>

                  <div className="h-px bg-neutral-200" />

                  <div className="flex justify-between items-center">
                    <span className="font-bold text-neutral-900">
                      Total
                    </span>

                    <span className="text-xl font-bold text-neutral-900">
                      {formatPrice(total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-neutral-500 pt-1">
                    <Truck className="w-3.5 h-3.5" />
                    Free delivery
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Secure checkout
                  </div>
                </div>
              </div>

              <div className="hidden lg:flex items-center justify-center gap-2 text-xs text-neutral-500">
                <Package className="w-3.5 h-3.5" />
                Need help?
                <a
                  href="#"
                  className="underline font-medium"
                >
                  Contact support
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Single reusable address modal */}
      <AddressModal
        open={addressModalOpen}
        onClose={closeAddressModal}
        address={address}
        setAddress={setAddress}
        errors={errors}
        setErrors={setErrors}
        onSave={handleSaveAddress}
        saving={savingEdit}
        isEdit={Boolean(editingId)}
      />

      <style>{`
        @keyframes slideUp {
          from {
            transform: translateY(16px);
            opacity: 0;
          }

          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .custom-location-marker {
          background: transparent !important;
          border: none !important;
        }

        .leaflet-container {
          font-family: inherit;
        }
      `}</style>
    </>
  );
};

export default Checkout;