import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useLocation as useRouterLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock3, Pill, ShieldCheck, Star } from 'lucide-react';
import { motion } from 'framer-motion';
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

const ProductDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { cart, addToCart, removeFromCart, getCartCount } = useCart();
  const { user } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const returnTo = useMemo(
    () => `${routerLocation.pathname}${routerLocation.search}`,
    [routerLocation.pathname, routerLocation.search]
  );

  useEffect(() => {
    let isCancelled = false;

    async function loadProduct() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          buildApiUrl(`/api/catalog/products/${encodeURIComponent(slug || '')}`)
        );

        if (!response.ok) {
          throw new Error('Failed to load product details');
        }

        const payload = await response.json();
        if (!isCancelled) {
          setProduct(payload.product || null);
          setRelatedProducts(payload.relatedProducts || []);
        }
      } catch (requestError) {
        if (!isCancelled) {
          setError(requestError.message || 'Failed to load product details');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      isCancelled = true;
    };
  }, [slug]);

  const getItemQuantity = (productId) => {
    const item = cart.find((cartItem) => cartItem.id === productId);
    return item ? item.quantity : 0;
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

  const handleAddToCart = (item, event) => {
    if (event) {
      event.stopPropagation();
    }

    if (!requireAuthenticatedCartAction()) {
      return;
    }

    addToCart(toCartItem(item));
  };

  const handleRemoveFromCart = (itemId, event) => {
    if (event) {
      event.stopPropagation();
    }
    removeFromCart(itemId);
  };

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
            <h1 className="text-sm font-black text-slate-900">Product Details</h1>
          </div>

          <Link
            to="/cart"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-lg"
          >
            Cart
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-rose-500 px-1 text-[10px]">
              {getCartCount()}
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-5">
        {loading && (
          <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
            <div className="h-[320px] animate-pulse rounded-3xl bg-slate-200" />
            <div className="h-[320px] animate-pulse rounded-3xl bg-slate-200" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && !product && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-slate-600">Product not found.</p>
          </div>
        )}

        {!loading && !error && product && (
          <>
            <section className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
              <motion.article
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_18px_38px_rgba(15,23,42,0.1)]"
              >
                <div className="relative h-full min-h-[320px] overflow-hidden bg-slate-100">
                  <img
                    src={resolveCatalogImage(
                      product.image,
                      product.categorySlug,
                      product.category,
                      product.slug
                    )}
                    alt={product.name}
                    className="block h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-900/50 to-transparent" />
                  {product.discountPercent > 0 && (
                    <span className="absolute left-4 top-4 rounded-xl bg-rose-500/95 px-3 py-1 text-xs font-black text-white">
                      {product.discountPercent}% OFF
                    </span>
                  )}
                  {product.prescriptionRequired && (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-xl bg-amber-100/95 px-3 py-1 text-xs font-black text-amber-700">
                      <AlertCircle size={13} />
                      Rx Required
                    </span>
                  )}
                </div>
              </motion.article>

              <motion.article
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-[0_18px_38px_rgba(14,165,233,0.12)]"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span className="rounded-full bg-cyan-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-700">
                    {product.category || 'General'}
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

                <h2 className="text-2xl font-black leading-tight text-slate-900">
                  {product.name}
                </h2>
                <p className="mt-1 text-sm font-semibold text-slate-500">{product.brand}</p>

                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 font-semibold text-amber-700">
                    <Star size={14} className="fill-amber-400 text-amber-400" />
                    {product.rating}
                  </span>
                  {product.prescriptionRequired && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700">
                      <AlertCircle size={12} />
                      Rx Required
                    </span>
                  )}
                  <span className="text-slate-500">{product.reviewCount} reviews</span>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-2xl font-black text-slate-900">
                    {formatCurrency(product.price)}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className="text-slate-400 line-through">
                      {formatCurrency(product.mrp)}
                    </span>
                    {product.discountPercent > 0 && (
                      <span className="font-bold text-emerald-600">
                        Save {product.discountPercent}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                  <Clock3 size={14} />
                  Delivery in {product.deliveryTime || '30 mins'}
                </div>

                <div className="mt-5">
                  {!user && (
                    <p className="mb-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                      Login or register to add this product to cart.
                    </p>
                  )}
                  {product.inStock ? (
                    getItemQuantity(product.id) === 0 ? (
                      <button
                        type="button"
                        onClick={(event) => handleAddToCart(product, event)}
                        className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-cyan-200"
                      >
                        Add to Cart
                      </button>
                    ) : (
                      <div className="flex items-center justify-center gap-5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-cyan-200">
                        <button
                          type="button"
                          onClick={(event) => handleRemoveFromCart(product.id, event)}
                        >
                          -
                        </button>
                        <span>{getItemQuantity(product.id)}</span>
                        <button
                          type="button"
                          onClick={(event) => handleAddToCart(product, event)}
                        >
                          +
                        </button>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full cursor-not-allowed rounded-xl bg-slate-100 px-4 py-3 text-sm font-black text-slate-400"
                    >
                      Out of Stock
                    </button>
                  )}
                </div>
              </motion.article>
            </section>

            <section className="mt-4 rounded-[30px] border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-black text-slate-900">Product Description</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Category
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {product.category || 'General'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Stock
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {product.stock} units available
                  </p>
                </div>
              </div>

              {Array.isArray(product.tags) && product.tags.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Tags
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-700"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {relatedProducts.length > 0 && (
              <section className="mt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-lg font-black text-slate-900">Related Products</h3>
                  <Link
                    to="/products"
                    className="text-xs font-bold uppercase tracking-wider text-cyan-700"
                  >
                    View All
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedProducts.map((relatedItem) => {
                    const quantity = getItemQuantity(relatedItem.id);

                    return (
                      <article
                        key={relatedItem.id}
                        onClick={() => navigate(`/products/${relatedItem.slug}`)}
                        className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                      >
                        <div className="mb-2 overflow-hidden rounded-xl bg-slate-100">
                          <img
                            src={resolveCatalogImage(
                              relatedItem.image,
                              relatedItem.categorySlug,
                              relatedItem.category,
                              relatedItem.slug
                            )}
                            alt={relatedItem.name}
                            className="h-28 w-full object-cover transition duration-500 group-hover:scale-110"
                          />
                        </div>
                        <h4 className="line-clamp-2 text-sm font-bold text-slate-800">
                          {relatedItem.name}
                        </h4>
                        <p className="mt-1 text-xs text-slate-500">{relatedItem.brand}</p>

                        <div className="mt-3 flex items-center justify-between">
                          <p className="text-sm font-black text-slate-900">
                            {formatCurrency(relatedItem.price)}
                          </p>
                          {quantity === 0 ? (
                            <button
                              type="button"
                              onClick={(event) => handleAddToCart(relatedItem, event)}
                              className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white"
                            >
                              Add
                            </button>
                          ) : (
                            <div className="flex items-center gap-3 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-bold text-white">
                              <button
                                type="button"
                                onClick={(event) =>
                                  handleRemoveFromCart(relatedItem.id, event)
                                }
                              >
                                -
                              </button>
                              <span>{quantity}</span>
                              <button
                                type="button"
                                onClick={(event) => handleAddToCart(relatedItem, event)}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {getCartCount() > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl bg-slate-900 p-3 text-white shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill size={16} />
              <span className="text-xs font-bold">
                {getCartCount()} item(s) in cart
              </span>
            </div>
            <Link to="/cart" className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-black">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={14} />
                View Cart
              </span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;
