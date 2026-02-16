import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation as useRouterLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Clock3,
  CreditCard,
  MapPin,
  Navigation,
  PackageCheck,
  Receipt,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { AuthContext } from '../context/AuthContext';
import { API_BASE_URL, buildApiUrl } from '../config/api';

const orderStatusSteps = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

const terminalStatuses = new Set(['delivered', 'cancelled']);

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatStatus(status) {
  return String(status || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDateTime(value) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function buildAddressLabel(address) {
  if (!address) {
    return '';
  }

  return [
    address.line1,
    address.line2,
    address.landmark,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ]
    .filter(Boolean)
    .join(', ');
}

function timelineStepState(currentStatus, stepKey) {
  const normalizedStatus = String(currentStatus || '').toLowerCase();

  if (normalizedStatus === 'cancelled') {
    return stepKey === 'placed' ? 'done' : 'pending';
  }

  const currentIndex = orderStatusSteps.findIndex((step) => step.key === normalizedStatus);
  const stepIndex = orderStatusSteps.findIndex((step) => step.key === stepKey);

  if (currentIndex === -1) {
    return stepIndex === 0 ? 'active' : 'pending';
  }
  if (stepIndex < currentIndex) {
    return 'done';
  }
  if (stepIndex === currentIndex) {
    return terminalStatuses.has(normalizedStatus) ? 'done' : 'active';
  }
  return 'pending';
}

function getLocationErrorMessage(errorCode) {
  switch (errorCode) {
    case 1:
      return 'Location permission denied.';
    case 2:
      return 'Location unavailable right now.';
    case 3:
      return 'Location request timed out.';
    default:
      return 'Unable to get your current location.';
  }
}

function getDeliveryHeadline(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'delivered') {
    return 'Your order has been delivered.';
  }
  if (normalized === 'cancelled') {
    return 'This order was cancelled.';
  }
  if (normalized === 'out_for_delivery') {
    return 'Rider is moving towards the delivery address.';
  }
  if (normalized === 'packed') {
    return 'Order packed and rider assignment is in progress.';
  }
  if (normalized === 'confirmed') {
    return 'Pharmacy confirmed your order.';
  }
  return 'Order placed and processing started.';
}

const OrderTracking = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { user, token } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [isOrdersExpanded, setIsOrdersExpanded] = useState(false);
  const [isItemsExpanded, setIsItemsExpanded] = useState(true);
  const [isPrescriptionPreviewOpen, setIsPrescriptionPreviewOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [userCoords, setUserCoords] = useState(null);
  const socketRef = useRef(null);

  const returnTo = useMemo(
    () => `${routerLocation.pathname}${routerLocation.search}`,
    [routerLocation.pathname, routerLocation.search]
  );

  const loadOrder = useCallback(
    async (options = {}) => {
      const { silent = false } = options;

      if (!token || !orderId) {
        return;
      }

      try {
        if (!silent) {
          setLoading(true);
        }
        setError('');

        const response = await fetch(
          buildApiUrl(`/api/orders/${encodeURIComponent(orderId)}`),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.msg || 'Failed to load order details');
        }

        setOrder(payload.order || null);
      } catch (requestError) {
        setOrder(null);
        setError(requestError.message || 'Failed to load order details');
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [orderId, token]
  );

  const loadOrders = useCallback(
    async (options = {}) => {
      const { silent = false } = options;

      if (!token) {
        return;
      }

      try {
        if (!silent) {
          setOrdersLoading(true);
        }
        setOrdersError('');

        const response = await fetch(buildApiUrl('/api/orders/my'), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.msg || 'Failed to load your orders');
        }

        const nextOrders = Array.isArray(payload.orders) ? payload.orders : [];
        setOrders(nextOrders);

        const requestedOrderExists = nextOrders.some((entry) => entry.id === orderId);
        if (!requestedOrderExists && nextOrders.length > 0 && orderId) {
          navigate(`/track/${nextOrders[0].id}`, { replace: true });
        }
      } catch (requestError) {
        setOrders([]);
        setOrdersError(requestError.message || 'Failed to load your orders');
      } finally {
        if (!silent) {
          setOrdersLoading(false);
        }
      }
    },
    [navigate, orderId, token]
  );

  const handleRefresh = useCallback(() => {
    loadOrder();
    loadOrders();
  }, [loadOrder, loadOrders]);

  const requestMyLocation = useCallback(() => {
    if (!window.navigator.geolocation) {
      setLocationError('Location is not supported in this browser.');
      return;
    }

    setIsLocating(true);
    setLocationError('');

    window.navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: Number(position.coords.latitude),
          lng: Number(position.coords.longitude),
        });
        setIsLocating(false);
      },
      (geoError) => {
        setLocationError(getLocationErrorMessage(geoError?.code));
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 20000,
      }
    );
  }, []);

  useEffect(() => {
    if (!user || !token) {
      navigate('/login', { state: { from: returnTo, reason: 'track_order' } });
      return;
    }

    loadOrder();
    loadOrders();
  }, [loadOrder, loadOrders, navigate, returnTo, token, user]);

  useEffect(() => {
    if (!user || !token) {
      return;
    }

    const intervalId = setInterval(() => {
      loadOrder({ silent: true });
      loadOrders({ silent: true });
    }, 25000);

    return () => clearInterval(intervalId);
  }, [loadOrder, loadOrders, token, user]);

  useEffect(() => {
    if (!user || !token || !orderId) {
      return undefined;
    }

    const socket = io(API_BASE_URL, {
      transports: ['websocket'],
      withCredentials: false,
    });
    socketRef.current = socket;

    const handleConnect = () => {
      socket.emit('user:watch-order', {
        orderId,
        userId: user.id,
      });
    };

    const mergeSocketOrder = (incomingOrder) => {
      if (!incomingOrder || !incomingOrder.id) {
        return;
      }

      setOrders((previousOrders) => {
        const filtered = previousOrders.filter((entry) => entry.id !== incomingOrder.id);
        const nextOrders = [incomingOrder, ...filtered];
        nextOrders.sort(
          (left, right) =>
            new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime()
        );
        return nextOrders;
      });

      if (incomingOrder.id !== orderId) {
        return;
      }

      setOrder((previousOrder) => {
        const previousPrescription = previousOrder?.prescription || {};
        const incomingPrescription = incomingOrder.prescription || {};
        return {
          ...incomingOrder,
          prescription: {
            ...incomingPrescription,
            dataUrl: incomingPrescription.dataUrl || previousPrescription.dataUrl || '',
            mimeType: incomingPrescription.mimeType || previousPrescription.mimeType || '',
            fileName: incomingPrescription.fileName || previousPrescription.fileName || '',
            uploadedAt: incomingPrescription.uploadedAt || previousPrescription.uploadedAt || null,
          },
        };
      });
    };

    socket.on('connect', handleConnect);
    socket.on('order:updated', mergeSocketOrder);
    socket.on('order:new', mergeSocketOrder);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('order:updated', mergeSocketOrder);
      socket.off('order:new', mergeSocketOrder);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [orderId, token, user?.id]);

  useEffect(() => {
    if (!order || userCoords || isLocating) {
      return;
    }
    requestMyLocation();
  }, [order, userCoords, isLocating, requestMyLocation]);

  const normalizedStatus = String(order?.status || '').toLowerCase();
  const activeOrderCount = useMemo(
    () =>
      orders.filter(
        (entry) => !terminalStatuses.has(String(entry?.status || '').toLowerCase())
      ).length,
    [orders]
  );
  const displayedOrders = useMemo(
    () => (isOrdersExpanded ? orders : orders.slice(0, 3)),
    [isOrdersExpanded, orders]
  );
  const deliveryAddressLabel = useMemo(
    () => buildAddressLabel(order?.shippingAddress),
    [order?.shippingAddress]
  );
  const deliveryCoordinates = useMemo(() => {
    const latitude = Number(order?.shippingAddress?.latitude);
    const longitude = Number(order?.shippingAddress?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return null;
    }

    return {
      lat: latitude,
      lng: longitude,
    };
  }, [order?.shippingAddress?.latitude, order?.shippingAddress?.longitude]);
  const riderCoords = order?.tracking?.riderLocation;
  const routeStartCoords = riderCoords || userCoords;

  const mapSrc = useMemo(() => {
    if (!deliveryAddressLabel && !deliveryCoordinates) {
      return '';
    }

    if (
      routeStartCoords &&
      Number.isFinite(Number(routeStartCoords.lat)) &&
      Number.isFinite(Number(routeStartCoords.lng)) &&
      deliveryCoordinates
    ) {
      return `https://maps.google.com/maps?saddr=${routeStartCoords.lat},${routeStartCoords.lng}&daddr=${deliveryCoordinates.lat},${deliveryCoordinates.lng}&z=14&output=embed`;
    }

    if (deliveryCoordinates) {
      return `https://maps.google.com/maps?q=${deliveryCoordinates.lat},${deliveryCoordinates.lng}&z=15&output=embed`;
    }

    const destinationParam = encodeURIComponent(deliveryAddressLabel);
    if (
      routeStartCoords &&
      Number.isFinite(Number(routeStartCoords.lat)) &&
      Number.isFinite(Number(routeStartCoords.lng))
    ) {
      return `https://maps.google.com/maps?saddr=${routeStartCoords.lat},${routeStartCoords.lng}&daddr=${destinationParam}&z=14&output=embed`;
    }

    return `https://maps.google.com/maps?q=${destinationParam}&z=15&output=embed`;
  }, [deliveryAddressLabel, deliveryCoordinates, routeStartCoords]);

  const etaLabel = useMemo(() => {
    if (normalizedStatus === 'delivered') {
      return 'Delivered';
    }
    if (normalizedStatus === 'cancelled') {
      return 'Cancelled';
    }

    const etaMinutes = Number(order?.tracking?.etaMinutes);
    if (Number.isFinite(etaMinutes) && etaMinutes >= 0) {
      return `${Math.max(1, Math.round(etaMinutes))} mins`;
    }

    return 'Updating...';
  }, [order?.tracking?.etaMinutes, normalizedStatus]);

  const canPreviewPrescription = Boolean(order?.prescription?.dataUrl);
  const isPrescriptionPdf = String(order?.prescription?.mimeType || '')
    .toLowerCase()
    .includes('pdf');

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-white to-slate-100 pb-24">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-700">
              Curexigo
            </p>
            <h1 className="text-sm font-black text-slate-900">Track Order</h1>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-lg"
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-5">
        {loading && (
          <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
            <div className="h-[280px] animate-pulse rounded-3xl bg-slate-200" />
            <div className="h-[280px] animate-pulse rounded-3xl bg-slate-200" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && !order && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-600">
            Order details are not available.
          </div>
        )}

        {!loading && !error && order && (
          <>
            <section className="mb-4 rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Your Orders</h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {orders.length} total order{orders.length === 1 ? '' : 's'} • {activeOrderCount}{' '}
                    active
                  </p>
                </div>

                {orders.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setIsOrdersExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700"
                  >
                    {isOrdersExpanded ? 'Show Less' : 'Show All'}
                    {isOrdersExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                )}
              </div>

              {ordersLoading && orders.length === 0 && (
                <p className="mb-2 text-xs font-semibold text-slate-500">Loading your orders...</p>
              )}

              {ordersError && (
                <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                  {ordersError}
                </p>
              )}

              {orders.length === 0 ? (
                <p className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                  No orders found for this account.
                </p>
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {displayedOrders.map((entry) => {
                    const entryStatus = String(entry.status || '').toLowerCase();
                    const isActive = !terminalStatuses.has(entryStatus);
                    const isCurrent = entry.id === order.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => navigate(`/track/${entry.id}`)}
                        className={`rounded-2xl border px-3 py-2 text-left transition ${
                          isCurrent
                            ? 'border-cyan-300 bg-cyan-50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-black text-slate-900">{entry.orderNumber}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                              isActive
                                ? 'bg-cyan-100 text-cyan-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {formatStatus(entry.status)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-500">
                          {formatDateTime(entry.createdAt)}
                        </p>
                        <p className="mt-1 text-sm font-black text-slate-800">
                          {formatCurrency(entry.grandTotal)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {!isOrdersExpanded && orders.length > 3 && (
                <p className="mt-2 text-[11px] font-semibold text-slate-500">
                  Showing latest 3 orders
                </p>
              )}
            </section>

            <section className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
              <article className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Order Number
                    </p>
                    <h2 className="text-xl font-black text-slate-900">{order.orderNumber}</h2>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-black ${
                      normalizedStatus === 'delivered'
                        ? 'bg-emerald-100 text-emerald-700'
                        : normalizedStatus === 'cancelled'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-cyan-100 text-cyan-700'
                    }`}
                  >
                    {formatStatus(order.status)}
                  </span>
                </div>

                <div className="space-y-3">
                  {orderStatusSteps.map((step) => {
                    const state = timelineStepState(order.status, step.key);
                    const isDone = state === 'done';
                    const isActive = state === 'active';

                    return (
                      <div
                        key={step.key}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        {isDone ? (
                          <CheckCircle2 size={17} className="mt-0.5 text-emerald-600" />
                        ) : isActive ? (
                          <CircleDot size={17} className="mt-0.5 text-cyan-600" />
                        ) : (
                          <CircleDot size={17} className="mt-0.5 text-slate-300" />
                        )}
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              isDone || isActive ? 'text-slate-800' : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </p>
                          {isActive && <p className="text-xs text-cyan-700">Current stage</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {normalizedStatus === 'cancelled' && (
                  <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    This order was cancelled.
                  </p>
                )}
              </article>

              <article className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-black text-slate-900">Order Overview</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Clock3 size={15} />
                    <span>Placed on {formatDateTime(order.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <CreditCard size={15} />
                    <span>Payment: {formatStatus(order.paymentMethod)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <ShieldCheck size={15} />
                    <span>Payment Status: {formatStatus(order.paymentStatus)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Receipt size={15} />
                    <span>Total: {formatCurrency(order.grandTotal)}</span>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <h4 className="mb-2 text-xs font-black uppercase tracking-wide text-slate-500">
                    Delivery Address
                  </h4>
                  <p className="text-sm font-semibold text-slate-800">
                    {order.shippingAddress?.recipientName} ({order.shippingAddress?.phone})
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{deliveryAddressLabel}</p>
                  {deliveryCoordinates && (
                    <p className="mt-1 text-[11px] font-semibold text-cyan-700">
                      GPS: {deliveryCoordinates.lat.toFixed(5)},{' '}
                      {deliveryCoordinates.lng.toFixed(5)}
                    </p>
                  )}
                </div>
              </article>
            </section>

            <section className="mt-4 rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Live Delivery Map</h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {getDeliveryHeadline(order.status)}
                  </p>
                </div>
                <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-black text-cyan-700">
                  ETA {etaLabel}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {mapSrc ? (
                    <iframe
                      title="Delivery map"
                      src={mapSrc}
                      className="h-[280px] w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="flex h-[280px] items-center justify-center p-4 text-center text-sm font-semibold text-slate-500">
                      Map unavailable for this delivery address.
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">
                      Rider
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {order.tracking?.riderName || 'Assigning rider...'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {order.tracking?.riderVehicle || 'Vehicle details will appear from rider app.'}
                    </p>
                    {order.tracking?.riderPhone && (
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        Contact: {order.tracking.riderPhone}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-3">
                    <div className="flex items-center gap-2">
                      <Navigation size={15} className="text-cyan-700" />
                      <p className="text-xs font-black uppercase tracking-wide text-cyan-800">
                        Live Position
                      </p>
                    </div>
                    {riderCoords ? (
                      <p className="mt-1 text-xs font-semibold text-cyan-900">
                        Rider pinged at {formatDateTime(riderCoords.updatedAt)}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs font-semibold text-cyan-900">
                        Waiting for rider app location ping.
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2">
                        <UserRound size={14} className="text-slate-700" />
                        <p className="text-xs font-black uppercase tracking-wide text-slate-600">
                          Your Location
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={requestMyLocation}
                        className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-black text-white"
                      >
                        {isLocating ? 'Updating...' : 'Update'}
                      </button>
                    </div>
                    {userCoords ? (
                      <p className="mt-2 text-xs font-semibold text-slate-700">
                        {userCoords.lat.toFixed(5)}, {userCoords.lng.toFixed(5)}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs font-semibold text-slate-500">
                        Share location for better route view.
                      </p>
                    )}
                    {locationError && (
                      <p className="mt-1 text-xs font-semibold text-rose-600">{locationError}</p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-4 rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
              <button
                type="button"
                onClick={() => setIsItemsExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <div>
                  <h3 className="text-lg font-black text-slate-900">Ordered Items</h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {order.items.length} item{order.items.length > 1 ? 's' : ''} in this order
                  </p>
                </div>
                <span className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700">
                  {isItemsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {isItemsExpanded && (
                <div className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <article
                      key={`${item.productId}-${item.name}`}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-sm font-bold text-slate-800">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.brand}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-cyan-700">
                              Qty {item.quantity}
                            </span>
                            {item.prescriptionRequired && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                <AlertCircle size={10} />
                                Rx
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <p className="text-sm font-black text-slate-900">
                        {formatCurrency(item.lineTotal)}
                      </p>
                    </article>
                  ))}

                  {order.prescription?.required && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
                      <h4 className="text-xs font-black uppercase tracking-wide text-amber-700">
                        Prescription
                      </h4>
                      <p className="mt-1 text-xs font-semibold text-amber-800">
                        {order.prescription.fileName
                          ? `Uploaded: ${order.prescription.fileName}`
                          : 'Prescription required'}
                      </p>
                      {order.prescription.uploadedAt && (
                        <p className="mt-1 text-[11px] text-amber-700">
                          Uploaded on {formatDateTime(order.prescription.uploadedAt)}
                        </p>
                      )}
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => canPreviewPrescription && setIsPrescriptionPreviewOpen(true)}
                          disabled={!canPreviewPrescription}
                          className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                            canPreviewPrescription
                              ? 'bg-amber-700 text-white'
                              : 'bg-amber-200 text-amber-600'
                          }`}
                        >
                          {canPreviewPrescription ? 'View Prescription' : 'Preview Not Available'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="mt-4 rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-lg font-black text-slate-900">Billing Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Item Total</span>
                  <span>{formatCurrency(order.itemTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span>{order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform Fee</span>
                  <span>{formatCurrency(order.platformFee)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-base font-black text-slate-900">
                  <span>Total Paid</span>
                  <span>{formatCurrency(order.grandTotal)}</span>
                </div>
              </div>
            </section>

            <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-900 p-4 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <PackageCheck size={16} />
                <span>
                  {terminalStatuses.has(normalizedStatus) ? 'Order cycle completed' : 'Order is active'}
                </span>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-black"
              >
                <MapPin size={14} />
                Shop More
              </Link>
            </div>
          </>
        )}
      </main>

      {isPrescriptionPreviewOpen && canPreviewPrescription && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/75 p-4">
          <div className="w-full max-w-4xl rounded-[28px] border border-slate-700 bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-700">
                  Prescription
                </p>
                <h3 className="text-base font-black text-slate-900">
                  {order.prescription.fileName || 'Uploaded file'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPrescriptionPreviewOpen(false)}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {isPrescriptionPdf ? (
                <iframe
                  title="Prescription preview"
                  src={order.prescription.dataUrl}
                  className="h-[75vh] w-full border-0"
                />
              ) : (
                <img
                  src={order.prescription.dataUrl}
                  alt="Prescription"
                  className="max-h-[75vh] w-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderTracking;
