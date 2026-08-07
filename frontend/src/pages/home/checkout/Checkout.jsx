import React, { useState } from "react";
import Navbar from "../../../components/navbar/Navbar";
import toast from "react-hot-toast";
import API from "../../../api/axios.js";

const emptyAddress = {
  fullName: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  isDefault: false,
};

const PAYMENT_METHODS = [
  { value: "COD", label: "Cash on Delivery" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Credit / Debit Card" },
];

const mapCartToItems = (cartDoc) =>
  (cartDoc?.items || []).map((item) => ({
    _id: item.product?._id || item.product,
    name: item.product?.name,
    price: item.product?.price ?? 0,
    qty: item.quantity,
    images: item.product?.images,
  }));

const mapSavedAddress = (doc) => ({
  _id: doc._id,
  fullName: doc.fullName || "",
  phone: doc.phone || "",
  street: doc.addressLine1 || "",
  city: doc.city || "",
  state: doc.state || "",
  pincode: doc.postalCode || "",
  country: doc.country || "India",
  isDefault: !!doc.isDefault,
});

const Checkout = () => {
  const [step, setStep] = useState(1);
  const [address, setAddress] = useState(emptyAddress);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);

  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState(null);

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // NEW: which saved address (by id) is currently being edited.
  // null = not editing. When set, the form below renders pre-filled
  // with that address's data instead of a blank "add new" form.
  const [editingId, setEditingId] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchCart = async () => {
    try {
      setCartLoading(true);
      setCartError(null);
      const { data } = await API.get("/cart");
      setCart(mapCartToItems(data.cart));
    } catch (err) {
      console.log(err);
      setCartError(err.response?.data?.message || "Unable to load cart");
    } finally {
      setCartLoading(false);
    }
  };

  const fetchAddresses = async () => {
    try {
      setAddressesLoading(true);
      const { data } = await API.get("auth/me");

      const mapped = (data.user.addresses || []).map(mapSavedAddress);
      setSavedAddresses(mapped);

      if (mapped.length > 0) {
        const defaultAddr = mapped.find((a) => a.isDefault) || mapped[0];
        setSelectedAddressId(defaultAddr._id);
        setShowNewAddressForm(false);
      } else {
        setShowNewAddressForm(true);
      }
    } catch (err) {
      console.log(err);
      setShowNewAddressForm(true);
    } finally {
      setAddressesLoading(false);
    }
  };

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
        setAddress(emptyAddress);
      }

      await fetchAddresses();
    } catch (err) {
      console.log(err);
      toast.error(err.response?.data?.message || "Unable to delete address");
    } finally {
      setDeletingId(null);
    }
  };

  // NEW: open the edit form pre-filled with an existing saved address.
  const handleStartEdit = (addr) => {
    setEditingId(addr._id);
    setShowNewAddressForm(false); // mutually exclusive with "add new"
    setErrors({});
    setAddress({
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      country: addr.country,
      isDefault: addr.isDefault,
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setAddress(emptyAddress);
    setErrors({});
  };

  // NEW: save changes to an existing saved address.
  // ASSUMPTION: PUT /auth/address/:id accepts the same shape as
  // POST /order/create's shippingAddress (addressLine1 / postalCode).
  // Adjust the endpoint/method (PUT vs PATCH) to match your backend.
  const handleSaveEdit = async () => {
    if (!validateAddress()) return;

    try {
      setSavingEdit(true);
      await API.put(`/auth/address/${editingId}`, {
        fullName: address.fullName,
        phone: address.phone,
        addressLine1: address.street,
        addressLine2: "",
        city: address.city,
        state: address.state,
        postalCode: address.pincode,
        country: address.country,
        isDefault: address.isDefault,
      });

      toast.success("Address updated");
      setEditingId(null);
      setAddress(emptyAddress);
      setSelectedAddressId(editingId);
      await fetchAddresses();
    } catch (err) {
      console.log(err);
      toast.error(err.response?.data?.message || "Unable to update address");
    } finally {
      setSavingEdit(false);
    }
  };

  React.useEffect(() => {
    fetchCart();
    fetchAddresses();
  }, []);

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddress((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validateAddress = () => {
    const required = ["fullName", "phone", "street", "city", "state", "pincode"];
    const next = {};
    required.forEach((field) => {
      if (!address[field]?.trim()) next[field] = "Required";
    });

    if (address.phone && !/^\d{10}$/.test(address.phone.trim())) {
      next.phone = "Enter a 10-digit number";
    }

    if (address.pincode && !/^\d{4,6}$/.test(address.pincode.trim())) {
      next.pincode = "Enter a valid pincode";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const getEffectiveAddress = () => {
    if (!showNewAddressForm && !editingId && selectedAddressId) {
      return savedAddresses.find((a) => a._id === selectedAddressId) || emptyAddress;
    }
    return address;
  };

  const goNext = () => {
    if (step === 1) {
      if (showNewAddressForm) {
        if (!validateAddress()) return;
      } else if (editingId) {
        // Shouldn't normally reach "Continue" while mid-edit since the
        // edit form has its own Save/Cancel buttons, but guard anyway.
        toast.error("Please save or cancel your address edit first");
        return;
      } else if (!selectedAddressId) {
        toast.error("Please select an address or add a new one");
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const placeOrder = async () => {
    const effective = getEffectiveAddress();

    try {
      setPlacing(true);

      const { data } = await API.post("/order/create", {
        shippingAddress: {
          fullName: effective.fullName,
          phone: effective.phone,
          addressLine1: effective.street,
          addressLine2: "",
          city: effective.city,
          state: effective.state,
          postalCode: effective.pincode,
          country: effective.country,
          isDefault: effective.isDefault,
        },
        paymentMethod: paymentMethod,
      });

      toast.success(data.message);
      console.log(data.order);

      setAddress(emptyAddress);
      setStep(1);
      setCart([]);

      if (showNewAddressForm) {
        fetchAddresses();
      }
    } catch (err) {
      console.log(err);
      console.log("Status:", err.response?.status);
      console.log("Response:", err.response?.data);
      toast.error(err.response?.data?.message || "Unable to place order");
    } finally {
      setPlacing(false);
    }
  };

  const inputClass = (field) =>
    `input input-bordered w-full ${errors[field] ? "input-error" : ""}`;

  const effective = getEffectiveAddress();
  // NEW: true whenever the address form (fields below) should render —
  // either adding a brand-new address, or editing an existing one.
  const showAddressForm = showNewAddressForm || !!editingId;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-neutral-100 pt-24 pb-12">
        <div className="max-w-5xl mx-auto px-6">
          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-neutral-900">Checkout</h1>
            <p className="text-neutral-500 mt-2">
              Complete your order in a few simple steps.
            </p>
          </div>

          {/* Progress */}
          <ul className="steps w-full mb-10">
            <li className={`step ${step >= 1 ? "step-primary" : ""}`}>Shipping</li>
            <li className={`step ${step >= 2 ? "step-primary" : ""}`}>Payment</li>
            <li className={`step ${step >= 3 ? "step-primary" : ""}`}>Review</li>
          </ul>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl shadow p-8">
                {/* Shipping */}
                {step === 1 && (
                  <>
                    <h2 className="text-2xl font-semibold mb-6">Shipping Details</h2>

                    {addressesLoading ? (
                      <p className="text-neutral-500 text-sm">Loading your addresses...</p>
                    ) : (
                      <>
                        {/* Saved address picker */}
                        {savedAddresses.length > 0 && !showAddressForm && (
                          <div className="space-y-3 mb-6">
                            {savedAddresses.map((addr) => (
                              <div
                                key={addr._id}
                                role="radio"
                                aria-checked={selectedAddressId === addr._id}
                                tabIndex={0}
                                onClick={() => setSelectedAddressId(addr._id)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    setSelectedAddressId(addr._id);
                                  }
                                }}
                                className={`flex items-start gap-3 border rounded-xl p-4 cursor-pointer transition-colors ${
                                  selectedAddressId === addr._id
                                    ? "border-neutral-900 bg-neutral-50"
                                    : "border-neutral-200 hover:border-neutral-300"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="savedAddress"
                                  className="radio radio-sm mt-1 pointer-events-none"
                                  checked={selectedAddressId === addr._id}
                                  readOnly
                                />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-neutral-900">
                                      {addr.fullName}
                                    </p>
                                    {addr.isDefault && (
                                      <span className="text-xs bg-neutral-900 text-white px-2 py-0.5 rounded-full">
                                        Default
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm text-neutral-600 mt-1">
                                    {addr.street}, {addr.city}, {addr.state} {addr.pincode},{" "}
                                    {addr.country}
                                  </p>
                                  <p className="text-sm text-neutral-500 mt-1">{addr.phone}</p>
                                </div>

                                {/* NEW: edit + delete actions, kept off the
                                    radio via stopPropagation same as delete */}
                                <div className="flex items-center gap-3 shrink-0">
                                  <button
                                    type="button"
                                    className="text-neutral-600 hover:text-neutral-900 text-sm font-medium"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleStartEdit(addr);
                                    }}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingId === addr._id}
                                    className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteAddress(addr._id);
                                    }}
                                  >
                                    {deletingId === addr._id ? "Deleting..." : "Delete"}
                                  </button>
                                </div>
                              </div>
                            ))}

                            <button
                              type="button"
                              className="btn btn-outline btn-sm mt-2"
                              onClick={() => {
                                setShowNewAddressForm(true);
                                setEditingId(null);
                                setAddress(emptyAddress);
                                setErrors({});
                              }}
                            >
                              + Add another address
                            </button>
                          </div>
                        )}

                        {/* Address form — shared between "add new" and "edit" */}
                        {showAddressForm && (
                          <>
                            {savedAddresses.length > 0 && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm mb-4 px-0"
                                onClick={() => {
                                  setShowNewAddressForm(false);
                                  setEditingId(null);
                                  setAddress(emptyAddress);
                                  setErrors({});
                                }}
                              >
                                ← Use a saved address instead
                              </button>
                            )}

                            <h3 className="text-sm font-semibold text-neutral-500 mb-4">
                              {editingId ? "Edit address" : "New address"}
                            </h3>

                            <div className="grid md:grid-cols-2 gap-5">
                              <div>
                                <input
                                  type="text"
                                  name="fullName"
                                  placeholder="Full Name"
                                  value={address.fullName}
                                  onChange={handleAddressChange}
                                  className={inputClass("fullName")}
                                />
                                {errors.fullName && (
                                  <p className="text-error text-xs mt-1">{errors.fullName}</p>
                                )}
                              </div>

                              <div>
                                <input
                                  type="tel"
                                  name="phone"
                                  placeholder="Phone Number"
                                  value={address.phone}
                                  onChange={handleAddressChange}
                                  className={inputClass("phone")}
                                />
                                {errors.phone && (
                                  <p className="text-error text-xs mt-1">{errors.phone}</p>
                                )}
                              </div>

                              <div className="md:col-span-2">
                                <textarea
                                  name="street"
                                  placeholder="Street Address"
                                  value={address.street}
                                  onChange={handleAddressChange}
                                  className={`textarea textarea-bordered w-full ${
                                    errors.street ? "textarea-error" : ""
                                  }`}
                                  rows="3"
                                ></textarea>
                                {errors.street && (
                                  <p className="text-error text-xs mt-1">{errors.street}</p>
                                )}
                              </div>

                              <div>
                                <input
                                  type="text"
                                  name="city"
                                  placeholder="City"
                                  value={address.city}
                                  onChange={handleAddressChange}
                                  className={inputClass("city")}
                                />
                                {errors.city && (
                                  <p className="text-error text-xs mt-1">{errors.city}</p>
                                )}
                              </div>

                              <div>
                                <input
                                  type="text"
                                  name="state"
                                  placeholder="State"
                                  value={address.state}
                                  onChange={handleAddressChange}
                                  className={inputClass("state")}
                                />
                                {errors.state && (
                                  <p className="text-error text-xs mt-1">{errors.state}</p>
                                )}
                              </div>

                              <div>
                                <input
                                  type="text"
                                  name="country"
                                  placeholder="Country"
                                  value={address.country}
                                  onChange={handleAddressChange}
                                  className="input input-bordered w-full"
                                />
                              </div>

                              <div>
                                <input
                                  type="text"
                                  name="pincode"
                                  placeholder="Pincode"
                                  value={address.pincode}
                                  onChange={handleAddressChange}
                                  className={inputClass("pincode")}
                                />
                                {errors.pincode && (
                                  <p className="text-error text-xs mt-1">{errors.pincode}</p>
                                )}
                              </div>

                              <label className="flex items-center gap-2 md:col-span-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  name="isDefault"
                                  checked={address.isDefault}
                                  onChange={(e) =>
                                    setAddress((prev) => ({
                                      ...prev,
                                      isDefault: e.target.checked,
                                    }))
                                  }
                                  className="checkbox checkbox-sm"
                                />
                                <span className="text-sm text-neutral-600">
                                  Save as default address
                                </span>
                              </label>
                            </div>

                            {/* NEW: Save/Cancel row shown only while editing.
                                For "add new", the normal Continue button
                                below (step footer) carries the form forward
                                as before. */}
                            {editingId && (
                              <div className="flex gap-3 mt-6">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={savingEdit}
                                  onClick={handleSaveEdit}
                                >
                                  {savingEdit ? "Saving..." : "Save changes"}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={savingEdit}
                                  onClick={handleCancelEdit}
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </>
                )}

                {/* Payment */}
                {step === 2 && (
                  <>
                    <h2 className="text-2xl font-semibold mb-6">Payment Method</h2>

                    <div className="space-y-4">
                      {PAYMENT_METHODS.map((method) => (
                        <label
                          key={method.value}
                          className="flex items-center gap-3 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="payment"
                            className="radio radio-primary"
                            checked={paymentMethod === method.value}
                            onChange={() => setPaymentMethod(method.value)}
                          />
                          {method.label}
                        </label>
                      ))}
                    </div>
                  </>
                )}

                {/* Review */}
                {step === 3 && (
                  <>
                    <h2 className="text-2xl font-semibold mb-6">Review Order</h2>

                    <div className="mb-6">
                      <h3 className="font-semibold mb-2">Deliver to</h3>
                      <p className="text-neutral-600 text-sm">
                        {effective.fullName} · {effective.phone}
                        <br />
                        {effective.street}, {effective.city}, {effective.state}{" "}
                        {effective.pincode}, {effective.country}
                      </p>
                    </div>

                    <div className="mb-6">
                      <h3 className="font-semibold mb-2">Payment</h3>
                      <p className="text-neutral-600 text-sm">
                        {PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.label}
                      </p>
                    </div>

                    {cart.length === 0 ? (
                      <p className="text-neutral-500">No products in cart.</p>
                    ) : (
                      <div className="space-y-4">
                        {cart.map((item) => (
                          <div
                            key={item._id || item.id}
                            className="flex justify-between border-b pb-3"
                          >
                            <div>
                              <p className="font-semibold">{item.name}</p>
                              <p className="text-sm text-neutral-500">Qty : {item.qty}</p>
                            </div>
                            <p className="font-semibold">₹{item.price * item.qty}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Buttons */}
              <div className="flex justify-between mt-8">
                <button
                  className="btn btn-outline"
                  disabled={step === 1}
                  onClick={() => setStep(step - 1)}
                >
                  Back
                </button>

                <button
                  className="btn btn-primary"
                  disabled={placing || !!editingId || (step === 3 && cart.length === 0)}
                  onClick={() => (step < 3 ? goNext() : placeOrder())}
                >
                  {placing ? "Placing..." : step === 3 ? "Place Order" : "Continue"}
                </button>
              </div>
            </div>

            {/* Right Summary */}
            <div>
              <div className="bg-white rounded-2xl shadow p-6 sticky top-28">
                <h2 className="text-2xl font-semibold mb-5">Order Summary</h2>

                <div className="flex justify-between mb-3">
                  <span>Items</span>
                  <span>{cart.length}</span>
                </div>

                <div className="flex justify-between mb-3">
                  <span>Shipping</span>
                  <span className="text-green-600">Free</span>
                </div>

                <hr className="my-4" />

                <div className="flex justify-between text-xl font-bold">
                  <span>Total</span>
                  <span>₹{total}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
};

export default Checkout;