import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Pill, Plus, Search, Sparkles, Star } from 'lucide-react';
import {
  Link,
  useLocation as useRouterLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { buildApiUrl } from '../config/api';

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

const ProductCatalog = () => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  const { cart, addToCart, removeFromCart, getCartCount } = useCart();
  const { user } = useContext(AuthContext);
  const returnTo = useMemo(
    () => `${routerLocation.pathname}${routerLocation.search}`,
    [routerLocation.pathname, routerLocation.search]
  );

  useEffect(() => {
    const queryCategory = searchParams.get('category');
    if (queryCategory) {
      setSelectedCategory(queryCategory.toLowerCase());
    }
  }, [searchParams]);

  useEffect(() => {
    let isCancelled = false;

    async function loadCatalogData() {
      try {
        setLoading(true);
        setError('');

        const [categoryResponse, productsResponse] = await Promise.all([
          fetch(buildApiUrl('/api/catalog/categories')),
          fetch(buildApiUrl('/api/catalog/products')),
        ]);

        if (!categoryResponse.ok || !productsResponse.ok) {
          throw new Error('Failed to load product catalog');
        }

        const categoryData = await categoryResponse.json();
        const productData = await productsResponse.json();

        if (!isCancelled) {
          setCategories(categoryData.categories || []);
          setProducts(productData.products || []);
        }
      } catch (requestError) {
        if (!isCancelled) {
          setError(requestError.message || 'Failed to load product catalog');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadCatalogData();

    return () => {
      isCancelled = true;
    };
  }, []);

  const getItemQuantity = (productId) => {
    const existingItem = cart.find((item) => item.id === productId);
    return existingItem ? existingItem.quantity : 0;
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

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' || product.categorySlug === selectedCategory;

      const matchesSearch =
        !query ||
        [product.name, product.brand, product.category, product.description]
          .filter(Boolean)
          .some((text) => text.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const categoryTabs = useMemo(
    () => [{ id: 'all', name: 'All' }, ...categories],
    [categories]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-white to-slate-100 pb-24">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="px-4 pb-3 pt-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-emerald-500 text-white shadow-lg">
                <Pill size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-700">
                  Curexigo Pharmacy
                </p>
                <h1 className="truncate text-lg font-black text-slate-900">
                  Medicine Catalog
                </h1>
              </div>
            </div>

            <Link
              to="/cart"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-lg"
            >
              Cart
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-rose-500 px-1 text-[10px]">
                {getCartCount()}
              </span>
            </Link>
          </div>

          <label className="relative mb-3 block">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search products, brands, categories..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-cyan-300 focus:shadow-[0_0_0_4px_rgba(34,211,238,0.15)]"
            />
          </label>

          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>
              {loading ? 'Loading catalog...' : `${filteredProducts.length} products available`}
            </span>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="rounded-full bg-cyan-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-700"
              >
                Clear Filter
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto border-t border-slate-100">
          <div className="flex gap-2 px-4 py-3">
            {categoryTabs.map((category) => {
              const categoryId = category.slug || category.id;
              const isActive = selectedCategory === categoryId;

              return (
                <button
                  key={categoryId}
                  type="button"
                  onClick={() => setSelectedCategory(categoryId)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-600 to-emerald-500 text-white shadow'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-cyan-200 hover:text-cyan-700'
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {error && (
        <div className="px-4 pt-4">
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </div>
        </div>
      )}

      <section className="px-4 pt-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(loading ? Array.from({ length: 6 }) : filteredProducts).map(
            (product, index) => {
              if (loading) {
                return (
                  <div
                    key={`product-skeleton-${index}`}
                    className="h-[262px] animate-pulse rounded-2xl bg-slate-200"
                  />
                );
              }

              const quantity = getItemQuantity(product.id);

              return (
                <article
                  key={product.id}
                  onClick={() => navigate(`/products/${product.slug}`)}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 p-3 shadow-[0_14px_30px_rgba(15,23,42,0.09)] transition hover:-translate-y-1.5 hover:shadow-[0_18px_36px_rgba(14,165,233,0.18)]"
                >
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_110%_-10%,rgba(6,182,212,0.18),transparent_50%),radial-gradient(circle_at_-20%_120%,rgba(16,185,129,0.16),transparent_48%)]" />
                  <div className="relative mb-3 overflow-hidden rounded-2xl bg-slate-100">
                    <div className="absolute left-2 top-2 z-10 flex items-center gap-1.5">
                      {product.prescriptionRequired && (
                        <span className="rounded-lg bg-amber-100/95 px-2 py-1 text-[10px] font-black text-amber-700 shadow-sm">
                          Rx
                        </span>
                      )}
                      {product.discountPercent > 0 && (
                        <span className="rounded-lg bg-rose-500/95 px-2 py-1 text-[10px] font-black text-white shadow-sm">
                          {product.discountPercent}% OFF
                        </span>
                      )}
                    </div>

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

                  <div className="relative mb-3 min-h-[80px]">
                    <h3 className="line-clamp-2 text-sm font-black leading-snug text-slate-900">
                      {product.name}
                    </h3>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      {product.brand}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 font-semibold text-amber-700">
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        {product.rating}
                      </span>
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
                          product.inStock
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>

                  <div className="relative mt-auto rounded-2xl border border-slate-100 bg-white/90 p-2.5">
                    <div className="mb-2 flex items-end justify-between gap-2">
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
                    </div>

                    {product.inStock ? (
                      quantity === 0 ? (
                        <button
                          type="button"
                          onClick={(event) => handleAddToCart(product, event)}
                          className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 py-2.5 text-xs font-black text-white shadow-md shadow-cyan-200 transition"
                        >
                          Add to Cart
                        </button>
                      ) : (
                        <div className="flex items-center justify-center gap-4 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 py-2.5 text-xs font-bold text-white shadow-md shadow-cyan-200">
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
                            <Plus size={14} />
                          </button>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full cursor-not-allowed rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-400"
                      >
                        Out of Stock
                      </button>
                    )}
                  </div>
                </article>
              );
            }
          )}
        </div>

        {!loading && filteredProducts.length === 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
              <Sparkles size={18} />
            </div>
            <p className="text-sm font-bold text-slate-800">No matching products found</p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different search keyword or clear category filter.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default ProductCatalog;
