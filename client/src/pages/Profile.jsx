import React, { useContext, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, Clock3, LogOut, Mail, PackageCheck, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { buildApiUrl } from '../config/api';

function getInitial(nameOrEmail) {
  if (!nameOrEmail || typeof nameOrEmail !== 'string') {
    return 'G';
  }
  return nameOrEmail.trim().charAt(0).toUpperCase();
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

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

const Profile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { user, token, logout, updateProfile } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const displayName = user?.name || 'Guest User';
  const displayEmail = user?.email || 'Not signed in';
  const avatarUrl = user?.avatarUrl || '';
  const initial = getInitial(user?.name || user?.email);

  useEffect(() => {
    if (!user || !token) {
      setOrders([]);
      setOrdersError('');
      return;
    }

    let cancelled = false;

    async function loadOrders() {
      try {
        setOrdersLoading(true);
        setOrdersError('');

        const response = await fetch(buildApiUrl('/api/orders/my'), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.msg || 'Failed to load order history');
        }

        if (cancelled) {
          return;
        }

        const nextOrders = Array.isArray(payload.orders) ? payload.orders : [];
        setOrders(nextOrders);
      } catch (error) {
        if (!cancelled) {
          setOrders([]);
          setOrdersError(error.message || 'Failed to load order history');
        }
      } finally {
        if (!cancelled) {
          setOrdersLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      cancelled = true;
    };
  }, [token, user]);

  const handlePickImage = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const imageData = reader.result;
      if (typeof imageData === 'string') {
        updateProfile({ avatarUrl: imageData });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-5">
      <div className="mx-auto w-full max-w-lg">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-cyan-600 to-emerald-500 px-5 py-6 text-white">
            <h1 className="text-2xl font-black">Profile</h1>
            <p className="mt-1 text-sm text-cyan-50">
              Manage your account and profile photo.
            </p>
          </div>

          <div className="p-5">
            <div className="mb-5 flex items-center gap-4">
              <div className="relative">
                <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-800 text-2xl font-black text-white">
                      {initial}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handlePickImage}
                  className="absolute -bottom-1 -right-1 rounded-full bg-cyan-600 p-2 text-white shadow-lg"
                >
                  <Camera size={14} />
                </button>
              </div>

              <div>
                <h2 className="text-xl font-black text-slate-900">{displayName}</h2>
                <p className="text-sm text-slate-500">{displayEmail}</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />

            {user ? (
              <>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3">
                    <User size={16} className="text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">{displayName}</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3">
                    <Mail size={16} className="text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">{displayEmail}</span>
                  </div>
                </div>

                <div className="mt-6 flex gap-2">
                  <button
                    type="button"
                    onClick={handlePickImage}
                    className="w-full rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2.5 text-sm font-bold text-cyan-700"
                  >
                    Change Photo
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white"
                  >
                    <LogOut size={14} />
                    Logout
                  </button>
                </div>

                <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-slate-900">Order History</h3>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-black text-slate-700">
                      {orders.length}
                    </span>
                  </div>

                  {ordersLoading && (
                    <p className="text-xs font-semibold text-slate-500">Loading your orders...</p>
                  )}

                  {ordersError && (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                      {ordersError}
                    </p>
                  )}

                  {!ordersLoading && !ordersError && orders.length === 0 && (
                    <p className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                      No orders yet.
                    </p>
                  )}

                  {!ordersLoading && !ordersError && orders.length > 0 && (
                    <div className="space-y-2">
                      {orders.map((order) => (
                        <Link
                          key={order.id}
                          to={`/track/${order.id}`}
                          className="block rounded-xl border border-slate-200 bg-white px-3 py-2 transition hover:border-cyan-300"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-black text-slate-900">{order.orderNumber}</p>
                            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-black text-cyan-700">
                              {formatStatus(order.status)}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock3 size={12} />
                              {formatDateTime(order.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <PackageCheck size={12} />
                              {order.items?.length || 0} item{(order.items?.length || 0) > 1 ? 's' : ''}
                            </span>
                          </div>

                          <p className="mt-1 text-sm font-black text-slate-800">
                            {formatCurrency(order.grandTotal)}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              </>
            ) : (
              <div className="space-y-3">
                <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                  Sign in to save your profile photo and account details.
                </p>
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    className="w-full rounded-xl bg-cyan-600 px-4 py-2.5 text-center text-sm font-bold text-white"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-bold text-slate-700"
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;
