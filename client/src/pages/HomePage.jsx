import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  RefreshCw,
  Tag,
  Sparkles,
  Laptop,
  Headphones,
  Home,
  ShoppingBag,
  Compass,
  Watch,
  Package,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { productService } from '../services/productService';
import { formatCurrency, resolveImageUrl } from '../services/api';
import ProductCard from '../components/common/ProductCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const ICON_MAP = {
  Headphones,
  Laptop,
  Home,
  ShoppingBag,
  Compass,
  Watch,
  Package,
  BookOpen,
};

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [popular, setPopular] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(false);

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setApiError(false);
    try {
      const [catRes, featRes, popRes, newRes] = await Promise.all([
        productService.getCategories(),
        productService.getProducts({ featured: 'true', limit: 8 }),
        productService.getProducts({ sort: 'popular', limit: 8 }),
        productService.getProducts({ sort: 'newest', limit: 8 }),
      ]);
      setCategories(catRes.categories || []);
      setFeatured(featRes.products || []);
      setPopular(popRes.products || []);
      setNewArrivals(newRes.products || []);
    } catch {
      setApiError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const heroProducts = featured.slice(0, 4);

  return (
    <div>
      {/* Editorial Storefront Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.32),_transparent_55%)]" />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 relative">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                India&apos;s Curated Marketplace • 60+ Verified Products
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem] leading-[1.08]">
                Everything you need,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-emerald-300">
                  delivered across India.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-slate-300 sm:text-lg leading-relaxed">
                Shop flagship audio, 5G smartphones, workstation gear, home appliances, and
                everyday fashion priced transparently in Indian Rupees (₹).
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-500 transition"
                >
                  Explore All 60 Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/category/electronics-audio"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-white/5 px-6 py-3.5 text-sm font-semibold text-slate-100 hover:bg-white/10 transition"
                >
                  Electronics & Audio
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                  <Tag className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>
                    Code <strong className="text-white font-mono">WELCOME10</strong>: 10% OFF ₹999+
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                  <Tag className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>
                    Code <strong className="text-white font-mono">FLAT500</strong>: ₹500 OFF ₹2,999+
                  </span>
                </div>
              </div>
            </div>

            {/* Live Hero Deal Grid */}
            <div className="lg:col-span-6">
              {heroProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-3.5">
                  {heroProducts.map((item) => (
                    <Link
                      key={item._id}
                      to={`/products/${item.slug || item._id}`}
                      className="group rounded-2xl border border-white/10 bg-white/10 backdrop-blur-md p-3.5 hover:bg-white/15 transition"
                    >
                      <div className="aspect-[4/3] rounded-xl bg-white/95 p-2 overflow-hidden">
                        <img
                          src={resolveImageUrl(item.images?.[0])}
                          alt={item.name}
                          className="h-full w-full object-contain group-hover:scale-105 transition"
                        />
                      </div>
                      <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300 truncate">
                        {item.brand}
                      </p>
                      <p className="text-xs font-bold text-white line-clamp-1">{item.name}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-sm font-extrabold text-emerald-300">
                          {formatCurrency(item.price)}
                        </span>
                        {item.compareAtPrice > item.price && (
                          <span className="text-[11px] text-slate-400 line-through">
                            {formatCurrency(item.compareAtPrice)}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                    <img
                      src="/products/headphones.svg"
                      alt="Studio Headphones"
                      className="h-36 w-full object-contain rounded-xl"
                    />
                    <p className="mt-3 text-xs font-bold text-indigo-300">SOUNDCRAFT INDIA</p>
                    <p className="text-sm font-bold text-white">Studio ANC Headphones</p>
                  </div>
                  <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                    <img
                      src="/products/smartphone.svg"
                      alt="5G Smartphone"
                      className="h-36 w-full object-contain rounded-xl"
                    />
                    <p className="mt-3 text-xs font-bold text-indigo-300">ONENORD 5G</p>
                    <p className="text-sm font-bold text-white">AMOLED 5G Smartphone</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Fast Nationwide Delivery</p>
              <p className="text-xs text-slate-500">Free delivery on orders above ₹999</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">UPI, Cards &amp; COD Ready</p>
              <p className="text-xs text-slate-500">Safe checkout with instant confirmation</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Live Order Tracking</p>
              <p className="text-xs text-slate-500">Real-time notifications & invoices</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Verified Indian Sellers</p>
              <p className="text-xs text-slate-500">Bengaluru, Mumbai & New Delhi</p>
            </div>
          </div>
        </div>
      </section>

      {apiError ? (
        <div className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
            <h2 className="mt-2 text-lg font-bold text-rose-900">
              Unable to reach the EasyMart backend server
            </h2>
            <p className="mt-1 text-sm text-rose-700">
              Make sure your Express backend is running and MongoDB is connected, then click Retry.
            </p>
            <button
              type="button"
              onClick={loadHomeData}
              className="mt-4 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              Retry Connection
            </button>
          </div>
        </div>
      ) : loading ? (
        <LoadingSpinner label="Loading EasyMart storefront..." />
      ) : (
        <>
          {/* Shop by Category (8 Categories) */}
          <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Shop by Category</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Explore 8 curated departments across technology, home, apparel, and fitness.
                </p>
              </div>
              <Link
                to="/products"
                className="text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1 shrink-0"
              >
                All Products <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-4">
              {categories.map((cat) => {
                const Icon = ICON_MAP[cat.icon] || Package;
                return (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white transition">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{cat.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {cat.productCount || 0} products
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Featured Bestsellers */}
          {featured.length > 0 && (
            <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">Featured Bestsellers</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Top-rated flagship picks hand-selected across categories.
                  </p>
                </div>
                <Link
                  to="/products?featured=true"
                  className="text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1 shrink-0"
                >
                  View Featured <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featured.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* Popular Across Store */}
          <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Trending Across India</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Most frequently ordered products across Electronics, Kitchen, and Apparel.
                </p>
              </div>
              <Link
                to="/products?sort=popular"
                className="text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1 shrink-0"
              >
                Explore All <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {popular.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </section>

          {/* Fresh Arrivals */}
          {newArrivals.length > 0 && (
            <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">New in the Catalogue</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest additions from Deshmukh Tech, Iyer Living & Mehta Urban Styles.
                  </p>
                </div>
                <Link
                  to="/products"
                  className="text-sm font-semibold text-brand-600 hover:underline flex items-center gap-1 shrink-0"
                >
                  Browse Full Store <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {newArrivals.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
