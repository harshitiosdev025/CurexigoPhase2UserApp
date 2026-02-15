import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BadgePercent,
  Clock3,
  ChevronRight,
  MapPin,
  MessageSquareHeart,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useLocation as useDeliveryLocation } from '../context/LocationContext';
import { AuthContext } from '../context/AuthContext';
import { buildApiUrl } from '../config/api';

const featureIconMap = {
  Zap,
  ShieldCheck,
  BadgePercent,
  MessageSquareHeart,
};

const fallbackHomeData = {
  categories: [
    {
      id: 'fallback-cat-1',
      name: 'Pain Relief',
      slug: 'pain-relief',
      image:
        '/catalog/category-default.jpg',
      color: 'bg-rose-50',
    },
    {
      id: 'fallback-cat-2',
      name: 'Cold & Cough',
      slug: 'cold-cough',
      image:
        '/catalog/category-default.jpg',
      color: 'bg-blue-50',
    },
    {
      id: 'fallback-cat-3',
      name: 'Vitamins',
      slug: 'vitamins',
      image:
        '/catalog/category-default.jpg',
      color: 'bg-amber-50',
    },
    {
      id: 'fallback-cat-4',
      name: 'Health Devices',
      slug: 'health-devices',
      image:
        '/catalog/category-default.jpg',
      color: 'bg-cyan-50',
    },
  ],
  trendingProducts: [
    {
      id: 'fallback-prd-1',
      name: 'Paracetamol 650 Tablet',
      brand: 'CureFast',
      category: 'Pain Relief',
      price: 38,
      mrp: 45,
      discountPercent: 16,
      rating: 4.6,
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
    {
      id: 'fallback-prd-2',
      name: 'Vitamin C + Zinc Tablets',
      brand: 'NutriLife',
      category: 'Vitamins',
      price: 299,
      mrp: 399,
      discountPercent: 25,
      rating: 4.7,
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
    {
      id: 'fallback-prd-3',
      name: 'SPF 50 Sunscreen Gel',
      brand: 'DermaLeaf',
      category: 'Skin Care',
      price: 399,
      mrp: 499,
      discountPercent: 20,
      rating: 4.5,
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
  ],
  essentialProducts: [
    {
      id: 'fallback-prd-4',
      name: 'Digital Thermometer',
      brand: 'MedTech',
      category: 'Health Devices',
      price: 349,
      mrp: 420,
      discountPercent: 17,
      rating: 4.6,
      deliveryTime: '29 mins',
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
    {
      id: 'fallback-prd-5',
      name: 'Cough Syrup 100ml',
      brand: 'BreathSure',
      category: 'Cold & Cough',
      price: 118,
      mrp: 145,
      discountPercent: 19,
      rating: 4.3,
      deliveryTime: '28 mins',
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
    {
      id: 'fallback-prd-6',
      name: 'Antiseptic Solution',
      brand: 'SafeCare',
      category: 'First Aid',
      price: 95,
      mrp: 120,
      discountPercent: 21,
      rating: 4.4,
      deliveryTime: '20 mins',
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
    {
      id: 'fallback-prd-7',
      name: 'Pulse Oximeter',
      brand: 'MedTech',
      category: 'Health Devices',
      price: 899,
      mrp: 1099,
      discountPercent: 18,
      rating: 4.7,
      deliveryTime: '35 mins',
      image:
        '/catalog/product-default.jpg',
      prescriptionRequired: false,
    },
  ],
  features: [
    {
      id: 'fallback-feature-1',
      title: '30 Min Delivery',
      subtitle: 'Express medicine delivery in your area.',
      iconKey: 'Zap',
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'fallback-feature-2',
      title: 'Licensed Pharmacies',
      subtitle: 'Sourced from verified pharmacy partners.',
      iconKey: 'ShieldCheck',
      color: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'fallback-feature-3',
      title: 'Best Price Promise',
      subtitle: 'Competitive prices with regular discounts.',
      iconKey: 'BadgePercent',
      color: 'bg-amber-50 text-amber-700',
    },
    {
      id: 'fallback-feature-4',
      title: '24x7 Pharmacist Help',
      subtitle: 'Chat with experts for medicine guidance.',
      iconKey: 'MessageSquareHeart',
      color: 'bg-violet-50 text-violet-700',
    },
  ],
};

const sectionVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: 'easeOut' },
  },
};

const staggerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { delayChildren: 0.01, staggerChildren: 0.03 },
  },
};

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function toCartItem(product) {
  return {
    id: product.id,
    name: product.name,
    image: product.image,
    price: product.price,
    prescriptionRequired: product.prescriptionRequired,
    category: product.category,
  };
}

function getInitial(nameOrEmail) {
  if (!nameOrEmail || typeof nameOrEmail !== 'string') {
    return 'G';
  }
  return nameOrEmail.trim().charAt(0).toUpperCase();
}

function toSlug(value) {
  if (!value || typeof value !== 'string') {
    return 'general';
  }

  return value
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'general';
}

function resolveCatalogImage(image, categorySlug, categoryName, itemSlug) {
  const slug = itemSlug || categorySlug || toSlug(categoryName);
  const isLegacyCatalogIcon =
    typeof image === 'string' &&
    image.startsWith('/catalog/categories/') &&
    image.endsWith('.svg');
  const isDefaultImage =
    !image ||
    image === '/catalog/product-default.jpg' ||
    image === '/catalog/category-default.jpg';

  if (!isDefaultImage && !isLegacyCatalogIcon) {
    return image;
  }

  return `https://picsum.photos/seed/curexigo-live-${slug}/960/720`;
}

const DEFAULT_LOCATION_ADDRESS = 'Select your location';

async function reverseGeocodeCoordinates(latitude, longitude) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1&accept-language=en`
    );

    if (!response.ok) {
      return '';
    }

    const payload = await response.json();
    return payload?.display_name || '';
  } catch (error) {
    return '';
  }
}

async function searchAddressSuggestions(query, signal) {
  const encodedQuery = encodeURIComponent(query);
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodedQuery}&accept-language=en`,
    { signal }
  );

  if (!response.ok) {
    throw new Error('Could not load address suggestions');
  }

  const payload = await response.json();
  if (!Array.isArray(payload)) {
    return [];
  }

  return payload.map((item, index) => ({
    id: `${item.place_id || index}`,
    displayName: item.display_name || '',
    lat: Number(item.lat),
    lon: Number(item.lon),
  }));
}

const Home = () => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { cart, addToCart, removeFromCart, getCartCount } = useCart();
  const { location, updateLocation } = useDeliveryLocation();
  const { user, token } = useContext(AuthContext);
  const locationRequestAttemptedRef = useRef(false);
  const locationSyncRef = useRef('');

  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [homeData, setHomeData] = useState(fallbackHomeData);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [requestingLocation, setRequestingLocation] = useState(false);
  const [locationPermission, setLocationPermission] = useState('prompt');
  const [locationErrorMessage, setLocationErrorMessage] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState('');
  const returnTo = useMemo(
    () => `${routerLocation.pathname}${routerLocation.search}`,
    [routerLocation.pathname, routerLocation.search]
  );

  const openLocationPicker = () => {
    setLocationErrorMessage('');
    setSuggestionsError('');
    setLocationSuggestions([]);
    setLocationQuery(
      location?.address && location.address !== DEFAULT_LOCATION_ADDRESS
        ? location.address
        : ''
    );
    setShowLocationPrompt(true);
  };

  const selectLocation = (nextAddress, latitude, longitude) => {
    if (!nextAddress) {
      return;
    }

    const roundedLat = Number(Number(latitude).toFixed(5));
    const roundedLng = Number(Number(longitude).toFixed(5));

    updateLocation({
      address: nextAddress,
      coordinates:
        Number.isFinite(roundedLat) && Number.isFinite(roundedLng)
          ? { lat: roundedLat, lng: roundedLng }
          : location?.coordinates || null,
      deliveryTime: '20-35 mins',
    });

    setLocationPermission('granted');
    setShowLocationPrompt(false);
    setLocationErrorMessage('');
    setSuggestionsError('');
    setLocationSuggestions([]);
    setLocationQuery(nextAddress);
  };

  const requestBrowserLocation = () => {
    if (!navigator.geolocation) {
      setLocationPermission('unsupported');
      setLocationErrorMessage('Geolocation is not supported in this browser.');
      setShowLocationPrompt(true);
      return;
    }

    locationRequestAttemptedRef.current = true;
    setRequestingLocation(true);
    setLocationErrorMessage('');

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const latitude = Number(coords.latitude.toFixed(5));
        const longitude = Number(coords.longitude.toFixed(5));
        const resolvedAddress =
          (await reverseGeocodeCoordinates(latitude, longitude)) ||
          `Current location (${latitude}, ${longitude})`;

        selectLocation(resolvedAddress, latitude, longitude);
        setRequestingLocation(false);
      },
      (geoError) => {
        setRequestingLocation(false);
        setShowLocationPrompt(true);

        if (geoError?.code === geoError.PERMISSION_DENIED) {
          setLocationPermission('denied');
          setLocationErrorMessage(
            'Location access is blocked. Enable location for this site in browser settings, then retry.'
          );
          return;
        }

        setLocationPermission('prompt');
        setLocationErrorMessage('Could not fetch your current location. Please try again.');
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 120000,
      }
    );
  };

  useEffect(() => {
    let isCancelled = false;

    async function loadHomeData() {
      let timeoutId;

      try {
        setLoading(true);
        setError('');
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 8000);

        const response = await fetch(buildApiUrl('/api/catalog/home'), {
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (!response.ok) {
          throw new Error('Failed to load catalog data');
        }

        const payload = await response.json();
        const safePayload = {
          categories: payload.categories || [],
          trendingProducts: payload.trendingProducts || [],
          essentialProducts: payload.essentialProducts || [],
          features: payload.features || [],
        };
        const hasData =
          safePayload.categories.length > 0 ||
          safePayload.trendingProducts.length > 0 ||
          safePayload.essentialProducts.length > 0 ||
          safePayload.features.length > 0;

        if (!isCancelled) {
          setHomeData(hasData ? safePayload : fallbackHomeData);
        }
      } catch (requestError) {
        if (!isCancelled) {
          setHomeData(fallbackHomeData);
          console.error('Catalog API unavailable, using fallback data:', requestError);
        }
      } finally {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadHomeData();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    if (location?.coordinates) {
      setShowLocationPrompt(false);
      return () => {
        isActive = false;
      };
    }

    if (!navigator.geolocation) {
      setLocationPermission('unsupported');
      setShowLocationPrompt(true);
      return () => {
        isActive = false;
      };
    }

    const syncPermissionState = async () => {
      if (!navigator.permissions?.query) {
        if (isActive) {
          setLocationPermission('prompt');
          setShowLocationPrompt(true);
        }
        return;
      }

      try {
        const permissionStatus = await navigator.permissions.query({
          name: 'geolocation',
        });

        if (!isActive) {
          return;
        }

        setLocationPermission(permissionStatus.state);
        setShowLocationPrompt(permissionStatus.state !== 'granted');

        if (
          permissionStatus.state === 'granted' &&
          !locationRequestAttemptedRef.current
        ) {
          requestBrowserLocation();
        }

        permissionStatus.onchange = () => {
          if (!isActive) {
            return;
          }
          setLocationPermission(permissionStatus.state);
          setShowLocationPrompt(permissionStatus.state !== 'granted');
        };
      } catch (permissionError) {
        if (isActive) {
          setLocationPermission('prompt');
          setShowLocationPrompt(true);
        }
      }
    };

    syncPermissionState();

    return () => {
      isActive = false;
    };
  }, [location?.coordinates]);

  useEffect(() => {
    if (!showLocationPrompt) {
      setSuggestionsLoading(false);
      return;
    }

    const normalizedQuery = locationQuery.trim();
    if (normalizedQuery.length < 3) {
      setLocationSuggestions([]);
      setSuggestionsError('');
      setSuggestionsLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        setSuggestionsLoading(true);
        setSuggestionsError('');
        const suggestions = await searchAddressSuggestions(
          normalizedQuery,
          controller.signal
        );

        if (!cancelled) {
          setLocationSuggestions(suggestions);
        }
      } catch (searchError) {
        if (!cancelled && searchError?.name !== 'AbortError') {
          setLocationSuggestions([]);
          setSuggestionsError('Could not fetch address suggestions right now.');
        }
      } finally {
        if (!cancelled) {
          setSuggestionsLoading(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [locationQuery, showLocationPrompt]);

  useEffect(() => {
    const latitude = Number(location?.coordinates?.lat);
    const longitude = Number(location?.coordinates?.lng);

    if (!user || !token || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return;
    }

    const syncKey = `${latitude.toFixed(5)}:${longitude.toFixed(5)}:${location?.address || ''}`;
    if (locationSyncRef.current === syncKey) {
      return;
    }
    locationSyncRef.current = syncKey;

    fetch(buildApiUrl('/api/users/me/location'), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        latitude,
        longitude,
        address: location?.address || '',
      }),
    }).catch(() => {
      // Keep UI non-blocking; location save retries next coordinate change.
    });
  }, [location?.address, location?.coordinates?.lat, location?.coordinates?.lng, token, user]);

  const getItemQuantity = (productId) => {
    const existingItem = cart.find((item) => item.id === productId);
    return existingItem ? existingItem.quantity : 0;
  };

  const openProductDetails = (product) => {
    const targetSlug = product?.slug || toSlug(product?.name || '');
    if (!targetSlug) {
      return;
    }
    navigate(`/products/${targetSlug}`);
  };

  const requireAuthenticatedCartAction = () => {
    if (user) {
      return true;
    }

    navigate('/login', {
      state: { from: returnTo, reason: 'cart_action' },
    });
    return false;
  };

  const handleAddToCart = (product, event) => {
    if (event) {
      event.stopPropagation();
    }

    if (!requireAuthenticatedCartAction()) {
      return;
    }

    addToCart(toCartItem(product));
  };

  const handleRemoveFromCart = (productId, event) => {
    if (event) {
      event.stopPropagation();
    }
    removeFromCart(productId);
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const trendingProducts = useMemo(() => {
    if (!normalizedSearch) {
      return homeData.trendingProducts;
    }

    return homeData.trendingProducts.filter((product) =>
      [product.name, product.brand, product.category, product.description]
        .filter(Boolean)
        .some((text) => text.toLowerCase().includes(normalizedSearch))
    );
  }, [homeData.trendingProducts, normalizedSearch]);

  const essentialProducts = useMemo(() => {
    if (!normalizedSearch) {
      return homeData.essentialProducts;
    }

    return homeData.essentialProducts.filter((product) =>
      [product.name, product.brand, product.category, product.description]
        .filter(Boolean)
        .some((text) => text.toLowerCase().includes(normalizedSearch))
    );
  }, [homeData.essentialProducts, normalizedSearch]);

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const deliveryAddress =
    location?.address && location.address !== DEFAULT_LOCATION_ADDRESS
      ? location.address
      : 'Home, 110001';
  const userAvatar = user?.avatarUrl || '';
  const userInitial = getInitial(user?.name || user?.email);

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <motion.header
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"
      >
        <div className="px-4 pb-4 pt-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.04 }}
                onClick={() => navigate('/profile')}
                className="h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-slate-200 shadow"
              >
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-slate-800 text-sm font-black text-white">
                    {userInitial}
                  </span>
                )}
              </motion.button>
              <motion.div
                whileHover={{ scale: 1.04 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="rounded-2xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-4 py-2 text-sm font-black text-white shadow-lg"
              >
                Curexigo
              </motion.div>
            </div>
            <motion.button
              type="button"
              onClick={openLocationPicker}
              whileTap={{ scale: 0.98 }}
              animate={{ y: [0, -1, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <MapPin size={14} className="text-cyan-600" />
              <span className="max-w-[140px] truncate">{deliveryAddress}</span>
            </motion.button>
          </div>

          <label className="relative block">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search medicines, vitamins, devices..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-cyan-300 focus:bg-white"
            />
          </label>
        </div>
      </motion.header>

      {showLocationPrompt && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[80] flex items-end bg-slate-900/45 p-4 sm:items-center sm:justify-center"
        >
          <motion.div
            initial={{ y: 24, opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-700">
              <MapPin size={18} />
            </div>
            <h3 className="text-xl font-black text-slate-900">Choose delivery location</h3>
            <p className="mt-1 text-sm text-slate-600">
              Use your current location or search and select an address.
            </p>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Current Address
              </p>
              <p className="mt-1 line-clamp-2 text-sm font-semibold text-slate-800">
                {deliveryAddress}
              </p>
            </div>

            <label className="relative mt-3 block">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={locationQuery}
                onChange={(event) => {
                  setLocationQuery(event.target.value);
                  setSuggestionsError('');
                }}
                placeholder="Search area, landmark, or full address"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-cyan-300"
              />
            </label>
            <p className="mt-1 text-[11px] text-slate-500">
              Type at least 3 characters to get suggestions.
            </p>

            {suggestionsLoading && (
              <p className="mt-2 text-xs font-medium text-cyan-700">
                Finding nearby matches...
              </p>
            )}

            {locationSuggestions.length > 0 && (
              <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
                {locationSuggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    type="button"
                    onClick={() =>
                      selectLocation(
                        suggestion.displayName,
                        suggestion.lat,
                        suggestion.lon
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50"
                  >
                    <p className="line-clamp-2 font-semibold">{suggestion.displayName}</p>
                  </button>
                ))}
              </div>
            )}

            {!suggestionsLoading &&
              locationQuery.trim().length >= 3 &&
              locationSuggestions.length === 0 &&
              !suggestionsError && (
                <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                  No matching addresses found. Try a more specific query.
                </p>
              )}

            {locationPermission === 'denied' && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                Browser has blocked location permission for this site.
                Please allow location in site settings and tap retry.
              </p>
            )}

            {suggestionsError && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                {suggestionsError}
              </p>
            )}

            {locationErrorMessage && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                {locationErrorMessage}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={requestBrowserLocation}
                disabled={requestingLocation}
                className="w-full rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-cyan-300"
              >
                {requestingLocation ? 'Detecting location...' : 'Use current location'}
              </button>
              <button
                type="button"
                onClick={() => setShowLocationPrompt(false)}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="px-4 pt-4"
      >
        <motion.div
          whileHover={{ y: -2, scale: 1.004 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-700 to-emerald-500 p-6 text-white shadow-xl shadow-cyan-200"
        >
          <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/15" />
          <div className="pointer-events-none absolute -bottom-10 right-12 h-28 w-28 rounded-full bg-emerald-300/30" />
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-cyan-100">
            Fast Medicine Delivery
          </p>
          <h1 className="mb-2 text-3xl font-black leading-tight">
            Trusted Pharmacy
            <br />
            at Your Doorstep
          </h1>
          <p className="max-w-[260px] text-sm text-cyan-50">
            Real medicines, verified pharmacies, and quick delivery whenever
            you need care.
          </p>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.2 }}
            className="mt-5 flex gap-3"
          >
            <Link
              to="/products"
              className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-cyan-700 shadow-md"
            >
              Browse Products
            </Link>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="rounded-xl border border-white/40 px-4 py-2 text-sm font-bold text-white"
            >
              Shop Now
            </button>
          </motion.div>
        </motion.div>
      </motion.section>

      {error && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 pt-4"
        >
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        </motion.section>
      )}

      <motion.section
        variants={sectionVariants}
        initial="visible"
        animate="visible"
        className="px-4 pt-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Why Curexigo</h2>
        </div>
        <motion.div
          variants={staggerVariants}
          initial="visible"
          animate="visible"
          className="grid grid-cols-2 gap-3"
        >
          {homeData.features.map((feature) => {
            const IconComponent = featureIconMap[feature.iconKey] || Sparkles;

            return (
              <motion.article
                key={feature.id}
                variants={sectionVariants}
                whileHover={{ y: -4, scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                className={`rounded-2xl p-4 shadow-sm ${feature.color}`}
              >
                <IconComponent size={18} className="mb-2" />
                <h3 className="text-sm font-bold">{feature.title}</h3>
                <p className="mt-1 text-xs opacity-80">{feature.subtitle}</p>
              </motion.article>
            );
          })}
        </motion.div>
      </motion.section>

      <motion.section
        variants={sectionVariants}
        initial="visible"
        animate="visible"
        className="px-4 pt-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Popular Categories</h2>
          <Link
            to="/products"
            className="text-xs font-bold uppercase tracking-wider text-cyan-700"
          >
            View All
          </Link>
        </div>
        <motion.div
          variants={staggerVariants}
          initial="visible"
          animate="visible"
          className="grid grid-cols-4 gap-3"
        >
          {homeData.categories.map((category) => (
            <motion.div
              key={category.id}
              variants={sectionVariants}
              whileHover={{ y: -4, scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            >
              <Link to={`/products?category=${category.slug}`} className="group text-center">
                <div
                  className={`${category.color} mx-auto mb-2 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-white shadow-sm`}
                >
                    <img
                      src={resolveCatalogImage(
                        category.image,
                        category.slug,
                        category.name,
                        category.slug
                      )}
                      alt={category.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                  />
                </div>
                <p className="line-clamp-2 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                  {category.name}
                </p>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </motion.section>

      <motion.section
        variants={sectionVariants}
        initial="visible"
        animate="visible"
        className="pt-8"
      >
        <div className="mb-4 flex items-center justify-between px-4">
          <h2 className="text-lg font-black text-slate-900">Trending Medicines</h2>
          <Link
            to="/products"
            className="text-xs font-bold uppercase tracking-wider text-cyan-700"
          >
            See All
          </Link>
        </div>

        <motion.div
          variants={staggerVariants}
          initial="visible"
          animate="visible"
          className="flex gap-4 overflow-x-auto px-4 pb-2"
        >
          {(loading ? Array.from({ length: 3 }) : trendingProducts).map(
            (product, index) => {
              if (loading) {
                return (
                  <div
                    key={`skeleton-${index}`}
                    className="h-[280px] w-[210px] flex-none animate-pulse rounded-3xl bg-slate-200"
                  />
                );
              }

              const quantity = getItemQuantity(product.id);

              return (
                <motion.article
                  key={product.id}
                  variants={sectionVariants}
                  whileHover={{ y: -6, scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                  onClick={() => openProductDetails(product)}
                  className="group relative w-[220px] flex-none cursor-pointer overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/95 p-3 shadow-[0_14px_34px_rgba(15,23,42,0.09)] backdrop-blur-sm transition"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-500" />
                  <div className="relative mb-3 overflow-hidden rounded-2xl bg-slate-100">
                    {product.discountPercent > 0 && (
                      <span className="absolute left-2 top-2 z-10 rounded-xl bg-rose-500/95 px-2 py-1 text-[10px] font-black text-white shadow-sm backdrop-blur">
                        {product.discountPercent}% OFF
                      </span>
                    )}
                    {product.prescriptionRequired && (
                      <span className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-xl bg-amber-100/95 px-2 py-1 text-[10px] font-black text-amber-700 shadow-sm">
                        <AlertCircle size={11} />
                        Rx
                      </span>
                    )}
                    <img
                      src={resolveCatalogImage(
                        product.image,
                        product.categorySlug,
                        product.category,
                        product.slug
                      )}
                      alt={product.name}
                      className="h-32 w-full object-cover transition duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900/45 to-transparent" />
                    <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700 shadow-sm">
                      {product.category || 'General'}
                    </span>
                  </div>

                  <div className="mb-3 min-h-[66px]">
                    <h3 className="line-clamp-2 text-sm font-black text-slate-900">
                      {product.name}
                    </h3>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      {product.brand}
                    </p>
                  </div>

                  <div className="mb-3 flex items-center justify-between text-xs">
                    <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-amber-700">
                      <Star size={12} className="fill-amber-400 text-amber-400" />
                      <span className="font-semibold">{product.rating}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Delivery in 20-35 min
                    </span>
                  </div>

                  <div className="mt-auto flex items-end justify-between gap-2">
                    <div>
                      <p className="text-base font-black text-slate-900">
                        {formatCurrency(product.price)}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <p className="text-[10px] text-slate-400 line-through">
                          {formatCurrency(product.mrp)}
                        </p>
                        {product.discountPercent > 0 && (
                          <p className="text-[10px] font-bold text-emerald-600">
                            Save {product.discountPercent}%
                          </p>
                        )}
                      </div>
                    </div>

                    {quantity === 0 ? (
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={(event) => handleAddToCart(product, event)}
                        className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-4 py-2 text-xs font-black text-white shadow-md shadow-cyan-200"
                      >
                        Add
                      </motion.button>
                    ) : (
                      <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-3 py-2 text-sm font-bold text-white shadow-md shadow-cyan-200">
                        <button
                          type="button"
                          onClick={(event) => handleRemoveFromCart(product.id, event)}
                        >
                          -
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          onClick={(event) => handleAddToCart(product, event)}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            }
          )}
        </motion.div>
      </motion.section>

      <motion.section
        variants={sectionVariants}
        initial="visible"
        animate="visible"
        className="px-4 pt-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Daily Essentials</h2>
          <Link
            to="/products"
            className="text-xs font-bold uppercase tracking-wider text-cyan-700"
          >
            More
          </Link>
        </div>

        <motion.div
          variants={staggerVariants}
          initial="visible"
          animate="visible"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {essentialProducts.map((product) => {
            const quantity = getItemQuantity(product.id);

            return (
              <motion.article
                key={product.id}
                variants={sectionVariants}
                whileHover={{ y: -5, scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                onClick={() => openProductDetails(product)}
                className="group relative cursor-pointer overflow-hidden rounded-[30px] border border-cyan-100 bg-white shadow-[0_14px_34px_rgba(14,165,233,0.14)] transition hover:-translate-y-1"
              >
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_110%_-10%,rgba(16,185,129,0.2),transparent_45%),radial-gradient(circle_at_-15%_120%,rgba(6,182,212,0.2),transparent_45%)]" />
                <div className="relative border-b border-slate-100 p-4">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="inline-flex rounded-full bg-cyan-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-700">
                      {product.category}
                    </div>
                    <div className="rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-cyan-700 shadow-sm">
                      {product.deliveryTime || '30 mins'}
                    </div>
                  </div>

                  <div className="absolute right-4 top-[44px] rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-cyan-700 shadow-sm">
                    {product.discountPercent > 0
                      ? `${product.discountPercent}% OFF`
                      : 'Best Value'}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/80 bg-white shadow-sm">
                      <img
                        src={resolveCatalogImage(
                          product.image,
                          product.categorySlug,
                          product.category,
                          product.slug
                        )}
                        alt={product.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-sm font-black leading-snug text-slate-900">
                        {product.name}
                      </h3>
                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        {product.brand}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                          <Star
                            size={12}
                            className="fill-amber-400 text-amber-400"
                          />
                          {product.rating}
                        </span>
                        {product.prescriptionRequired && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-700">
                            <AlertCircle size={11} />
                            Rx
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
                          <Clock3 size={12} />
                          {product.deliveryTime || '30 mins'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-base font-black text-slate-900">
                      {formatCurrency(product.price)}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <p className="text-[10px] text-slate-400 line-through">
                        {formatCurrency(product.mrp)}
                      </p>
                      {product.discountPercent > 0 && (
                        <p className="text-[10px] font-bold text-emerald-600">
                          Save {product.discountPercent}%
                        </p>
                      )}
                    </div>
                  </div>

                  {quantity === 0 ? (
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={(event) => handleAddToCart(product, event)}
                      className="rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-4 py-2 text-xs font-black text-white shadow-md shadow-cyan-200 transition"
                    >
                      Add to Cart
                    </motion.button>
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-3 py-2 text-xs font-bold text-white shadow-md shadow-cyan-200">
                      <button
                        type="button"
                        onClick={(event) => handleRemoveFromCart(product.id, event)}
                      >
                        -
                      </button>
                      <span>{quantity}</span>
                      <button
                        type="button"
                        onClick={(event) => handleAddToCart(product, event)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </motion.section>

      {getCartCount() > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed bottom-6 left-0 right-0 z-50 px-4"
        >
          <motion.button
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => navigate('/cart')}
            className="mx-auto flex w-full max-w-xl items-center justify-between rounded-2xl bg-slate-900 px-5 py-4 text-white shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <ShoppingCart size={22} />
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white">
                  {getCartCount()}
                </span>
              </div>
              <div className="text-left">
                <p className="text-sm font-bold">{getCartCount()} items in cart</p>
                <p className="text-[11px] text-slate-300">Tap to continue checkout</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-lg font-black">{formatCurrency(cartTotal)}</span>
              <ChevronRight size={20} />
            </div>
          </motion.button>
        </motion.div>
      )}
    </div>
  );
};

export default Home;
