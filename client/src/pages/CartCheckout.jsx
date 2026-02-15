import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronRight, Plus, Upload } from 'lucide-react';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { useLocation as useDeliveryLocation } from '../context/LocationContext';
import { buildApiUrl } from '../config/api';

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

const paymentMethods = [
  {
    id: 'upi',
    title: 'UPI',
    subtitle: 'Google Pay, PhonePe, Paytm',
  },
  {
    id: 'card',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay',
  },
  {
    id: 'netbanking',
    title: 'Net Banking',
    subtitle: 'All major banks supported',
  },
  {
    id: 'wallet',
    title: 'Wallet',
    subtitle: 'Fast checkout using wallet',
  },
  {
    id: 'cod',
    title: 'Cash on Delivery',
    subtitle: 'Pay when order arrives',
  },
];

const CartCheckout = () => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { cart, addToCart, removeFromCart, clearCart, getCartTotal } = useCart();
  const { user, token } = useContext(AuthContext);
  const { location } = useDeliveryLocation();
  const returnTo = useMemo(
    () => `${routerLocation.pathname}${routerLocation.search}`,
    [routerLocation.pathname, routerLocation.search]
  );
  const currentLat = Number.isFinite(Number(location?.coordinates?.lat))
    ? Number(location.coordinates.lat)
    : null;
  const currentLng = Number.isFinite(Number(location?.coordinates?.lng))
    ? Number(location.coordinates.lng)
    : null;

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressesError, setAddressesError] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    recipientName: user?.name || '',
    phone: '',
    line1: '',
    line2: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    latitude: currentLat,
    longitude: currentLng,
    isDefault: false,
  });
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [prescriptionDoc, setPrescriptionDoc] = useState({
    fileName: '',
    mimeType: '',
    dataUrl: '',
  });
  const [orderError, setOrderError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const itemTotal = getCartTotal();
  const deliveryFee = itemTotal > 499 ? 0 : 20;
  const platformFee = 5;
  const grandTotal = itemTotal + deliveryFee + platformFee;
  const hasPrescriptionItems = cart.some((item) => item.prescriptionRequired);

  useEffect(() => {
    if (!user || !token) {
      setAddresses([]);
      setSelectedAddressId('');
      return;
    }

    let isCancelled = false;

    async function loadAddresses() {
      try {
        setAddressesLoading(true);
        setAddressesError('');

        const response = await fetch(buildApiUrl('/api/users/addresses'), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.msg || 'Failed to load addresses');
        }

        if (isCancelled) {
          return;
        }

        const nextAddresses = payload.addresses || [];
        setAddresses(nextAddresses);

        if (nextAddresses.length > 0) {
          const defaultAddress = nextAddresses.find((address) => address.isDefault);
          setSelectedAddressId(defaultAddress?.id || nextAddresses[0].id);
        } else {
          setSelectedAddressId('');
        }
      } catch (error) {
        if (!isCancelled) {
          setAddressesError(error.message || 'Failed to load addresses');
        }
      } finally {
        if (!isCancelled) {
          setAddressesLoading(false);
        }
      }
    }

    loadAddresses();

    return () => {
      isCancelled = true;
    };
  }, [token, user]);

  const requireAuthenticatedOrderAction = () => {
    if (user) {
      return true;
    }

    navigate('/login', {
      state: { from: returnTo, reason: 'place_order' },
    });
    return false;
  };

  const handleAddressInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setAddressForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const resetAddressForm = () => {
    setAddressForm({
      label: 'Home',
      recipientName: user?.name || '',
      phone: '',
      line1: '',
      line2: '',
      landmark: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      latitude: currentLat,
      longitude: currentLng,
      isDefault: addresses.length === 0,
    });
  };

  useEffect(() => {
    if (!showAddressForm) {
      return;
    }

    if (currentLat === null || currentLng === null) {
      return;
    }

    setAddressForm((prev) => ({
      ...prev,
      latitude: prev.latitude === null ? currentLat : prev.latitude,
      longitude: prev.longitude === null ? currentLng : prev.longitude,
    }));
  }, [showAddressForm, currentLat, currentLng]);

  const handleSaveAddress = async (event) => {
    event.preventDefault();

    if (!requireAuthenticatedOrderAction()) {
      return;
    }

    try {
      setSavingAddress(true);
      setAddressesError('');
      setOrderError('');

      const response = await fetch(buildApiUrl('/api/users/addresses'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(addressForm),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.msg || 'Failed to save address');
      }

      const nextAddresses = payload.addresses || [];
      setAddresses(nextAddresses);
      const preferredAddress =
        nextAddresses.find((address) => address.isDefault) ||
        nextAddresses[nextAddresses.length - 1];
      setSelectedAddressId(preferredAddress?.id || '');
      setShowAddressForm(false);
      resetAddressForm();
    } catch (error) {
      setAddressesError(error.message || 'Failed to save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePrescriptionUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      setOrderError('Upload image or PDF prescription only.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setOrderError('Prescription file should be under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setPrescriptionDoc({
          fileName: file.name,
          mimeType: file.type,
          dataUrl: result,
        });
        setOrderError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleIncreaseQuantity = (item, event) => {
    if (event) {
      event.stopPropagation();
    }

    if (!requireAuthenticatedOrderAction()) {
      return;
    }

    addToCart(item);
  };

  const handlePlaceOrder = async () => {
    if (!requireAuthenticatedOrderAction()) {
      return;
    }

    setOrderError('');

    if (cart.length === 0) {
      return;
    }

    if (!selectedAddressId) {
      setOrderError('Please select or add a delivery address.');
      return;
    }

    if (hasPrescriptionItems && !prescriptionDoc.dataUrl) {
      setOrderError('Upload prescription to continue with Rx medicines.');
      return;
    }

    try {
      setSubmittingOrder(true);

      if (currentLat !== null && currentLng !== null) {
        try {
          await fetch(buildApiUrl('/api/users/me/location'), {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              latitude: currentLat,
              longitude: currentLng,
              address: location?.address || '',
            }),
          });
        } catch (locationUpdateError) {
          // Non-blocking: continue placing order even if location sync fails.
        }
      }

      const response = await fetch(buildApiUrl('/api/orders'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
          addressId: selectedAddressId,
          paymentMethod,
          prescription: hasPrescriptionItems ? prescriptionDoc : null,
          userLocation:
            currentLat !== null && currentLng !== null
              ? {
                  latitude: currentLat,
                  longitude: currentLng,
                  address: location?.address || '',
                }
              : null,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.msg || 'Failed to place order');
      }

      const placedOrder = payload.order;
      clearCart();
      setPrescriptionDoc({ fileName: '', mimeType: '', dataUrl: '' });
      navigate(`/track/${placedOrder?.id || placedOrder?.orderNumber || 'new-order'}`);
    } catch (error) {
      setOrderError(error.message || 'Failed to place order');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 pb-28 pt-4">
      <h1 className="mb-6 text-2xl font-black text-slate-900">My Cart</h1>

      {cart.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center">
          <p className="text-sm text-slate-500">Your cart is empty.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-cyan-600 px-4 py-2 text-sm font-bold text-white"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <>
          {!user && (
            <section className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-800">
                Login or register to place your order.
              </p>
              <div className="mt-3 flex gap-2">
                <Link
                  to="/login"
                  state={{ from: returnTo, reason: 'place_order' }}
                  className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-black text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  state={{ from: returnTo, reason: 'place_order' }}
                  className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-black text-amber-700"
                >
                  Register
                </Link>
              </div>
            </section>
          )}

          <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {cart.map((item) => (
              <article
                key={item.id}
                className="flex items-center justify-between border-b border-slate-100 py-3 last:border-b-0"
              >
                <div className="pr-3">
                  <h3 className="text-sm font-bold text-slate-800">{item.name}</h3>
                  <p className="text-xs text-slate-500">{item.category}</p>
                  {item.prescriptionRequired && (
                    <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      Rx Required
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-3 rounded-lg bg-slate-100 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="text-sm font-bold text-slate-700"
                    >
                      -
                    </button>
                    <span className="w-4 text-center text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => handleIncreaseQuantity(item, event)}
                      className="text-sm font-bold text-slate-700"
                    >
                      +
                    </button>
                  </div>
                  <span className="w-16 text-right text-sm font-bold text-slate-800">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              </article>
            ))}
          </section>

          {user && (
            <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">Delivery Address</h3>
                <button
                  type="button"
                  onClick={() => {
                    resetAddressForm();
                    setShowAddressForm((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2.5 py-1.5 text-xs font-black text-cyan-700"
                >
                  <Plus size={14} />
                  Add Address
                </button>
              </div>

              {addressesLoading && (
                <p className="text-xs text-slate-500">Loading your saved addresses...</p>
              )}

              {addressesError && (
                <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                  {addressesError}
                </p>
              )}

              {!addressesLoading && addresses.length > 0 && (
                <div className="space-y-2">
                  {addresses.map((address) => (
                    <label
                      key={address.id}
                      className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${
                        selectedAddressId === address.id
                          ? 'border-cyan-300 bg-cyan-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="selectedAddress"
                        checked={selectedAddressId === address.id}
                        onChange={() => setSelectedAddressId(address.id)}
                        className="mt-1"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-700">
                          {address.label} {address.isDefault ? '• Default' : ''}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-800">
                          {address.recipientName} • {address.phone}
                        </p>
                        <p className="text-xs text-slate-500">
                          {[
                            address.line1,
                            address.line2,
                            address.landmark,
                            address.city,
                            address.state,
                            address.postalCode,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                        {Number.isFinite(Number(address.latitude)) &&
                          Number.isFinite(Number(address.longitude)) && (
                            <p className="mt-1 text-[11px] font-semibold text-cyan-700">
                              GPS: {Number(address.latitude).toFixed(5)},{' '}
                              {Number(address.longitude).toFixed(5)}
                            </p>
                          )}
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {!addressesLoading && addresses.length === 0 && !showAddressForm && (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                  No saved addresses yet. Add one to continue.
                </p>
              )}

              {showAddressForm && (
                <form onSubmit={handleSaveAddress} className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-[11px] font-semibold text-cyan-700">
                    {currentLat !== null && currentLng !== null
                      ? `Using current location coordinates: ${currentLat.toFixed(5)}, ${currentLng.toFixed(5)}`
                      : 'Location coordinates not available. Enable location for accurate rider tracking.'}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      name="label"
                      value={addressForm.label}
                      onChange={handleAddressInputChange}
                      placeholder="Label (Home, Office)"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300"
                      required
                    />
                    <input
                      name="recipientName"
                      value={addressForm.recipientName}
                      onChange={handleAddressInputChange}
                      placeholder="Recipient Name"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300"
                      required
                    />
                    <input
                      name="phone"
                      value={addressForm.phone}
                      onChange={handleAddressInputChange}
                      placeholder="Phone Number"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300"
                      required
                    />
                    <input
                      name="postalCode"
                      value={addressForm.postalCode}
                      onChange={handleAddressInputChange}
                      placeholder="Postal Code"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300"
                      required
                    />
                    <input
                      name="line1"
                      value={addressForm.line1}
                      onChange={handleAddressInputChange}
                      placeholder="Address Line 1"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300 sm:col-span-2"
                      required
                    />
                    <input
                      name="line2"
                      value={addressForm.line2}
                      onChange={handleAddressInputChange}
                      placeholder="Address Line 2 (Optional)"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300 sm:col-span-2"
                    />
                    <input
                      name="landmark"
                      value={addressForm.landmark}
                      onChange={handleAddressInputChange}
                      placeholder="Landmark (Optional)"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300 sm:col-span-2"
                    />
                    <input
                      name="city"
                      value={addressForm.city}
                      onChange={handleAddressInputChange}
                      placeholder="City"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300"
                      required
                    />
                    <input
                      name="state"
                      value={addressForm.state}
                      onChange={handleAddressInputChange}
                      placeholder="State"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300"
                      required
                    />
                    <input
                      name="country"
                      value={addressForm.country}
                      onChange={handleAddressInputChange}
                      placeholder="Country"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-300 sm:col-span-2"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      name="isDefault"
                      checked={addressForm.isDefault}
                      onChange={handleAddressInputChange}
                    />
                    Set as default address
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingAddress}
                      className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-black text-white disabled:bg-cyan-300"
                    >
                      {savingAddress ? 'Saving...' : 'Save Address'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 text-sm font-bold text-slate-800">Payment Method</h3>
            <div className="space-y-2">
              {paymentMethods.map((method) => (
                <label
                  key={method.id}
                  className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${
                    paymentMethod === method.id
                      ? 'border-cyan-300 bg-cyan-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                    className="mt-1"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-800">{method.title}</p>
                    <p className="text-xs text-slate-500">{method.subtitle}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {hasPrescriptionItems && (
            <section className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="mb-2 flex items-center gap-2 text-amber-700">
                <AlertCircle size={16} />
                <h3 className="text-sm font-bold">Prescription Needed</h3>
              </div>
              <p className="mb-3 text-xs text-amber-700">
                One or more items require a valid doctor prescription.
              </p>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-amber-300 bg-white py-3 text-sm font-bold text-amber-700">
                <Upload size={16} />
                <span>{prescriptionDoc.fileName ? 'Change Prescription' : 'Upload Prescription'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handlePrescriptionUpload}
                  className="hidden"
                />
              </label>
              {prescriptionDoc.fileName && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={14} />
                  <span>{prescriptionDoc.fileName} uploaded</span>
                </div>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 text-sm font-bold text-slate-800">Bill Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Item Total</span>
                <span>{formatCurrency(itemTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Delivery Fee</span>
                <span>
                  {deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Platform Fee</span>
                <span>{formatCurrency(platformFee)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-base font-black text-slate-900">
                <span>To Pay</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </section>

          {orderError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
              {orderError}
            </div>
          )}

          <div className="fixed bottom-0 left-0 w-full border-t border-slate-200 bg-white p-4 pb-7 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
            <div className="mx-auto flex max-w-md items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Total
                </p>
                <h2 className="text-xl font-black text-slate-900">
                  {formatCurrency(grandTotal)}
                </h2>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submittingOrder}
                className="flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-200 disabled:bg-cyan-300"
              >
                {submittingOrder ? 'Placing...' : 'Place Order'}
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CartCheckout;
