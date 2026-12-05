import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { productService } from '../services/productService';
import { useDebounce } from '../hooks/useDebounce';
import ProductCard from '../components/common/ProductCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';

export default function ProductListPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(slug || searchParams.get('category') || 'all');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');
  const [featured, setFeatured] = useState(searchParams.get('featured') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    productService.getCategories().then((res) => setCategories(res.categories || []));
  }, []);

  // Sync URL route slug or query changes
  useEffect(() => {
    if (slug) {
      setCategory(slug);
      setPage(1);
    } else {
      setCategory(searchParams.get('category') || 'all');
    }
    if (searchParams.get('search') !== null) {
      setSearch(searchParams.get('search') || '');
    }
    if (searchParams.get('sort')) {
      setSort(searchParams.get('sort'));
    }
    if (searchParams.get('featured') === 'true') {
      setFeatured(true);
    }
  }, [slug, searchParams]);

  useEffect(() => {
    let active = true;
    const fetchCatalogue = async () => {
      setLoading(true);
      try {
        const params = {
          page,
          limit: 12,
          sort,
        };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (category && category !== 'all') params.category = category;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;
        if (minRating) params.minRating = minRating;
        if (inStock) params.inStock = 'true';
        if (featured) params.featured = 'true';

        const data = await productService.getProducts(params);
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchCatalogue();
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, minPrice, maxPrice, minRating, inStock, featured, sort, page]);

  const clearFilters = () => {
    setSearch('');
    setCategory(slug || 'all');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setInStock(false);
    setFeatured(false);
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const activeCategoryObj = categories.find(
    (c) => c.slug === category || c._id === category
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {activeCategoryObj ? activeCategoryObj.name : 'Product Catalogue'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {activeCategoryObj?.description ||
              `Showing ${pagination.total} verified product${pagination.total === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by keyword..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Sort: Top Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-brand-600" />
                Filters
              </div>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1"
              >
                <X className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            {/* Categories */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name} ({c.productCount || 0})
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Price Range (INR ₹)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: 'Under ₹1,000', min: '', max: '1000' },
                  { label: '₹1K–₹3K', min: '1000', max: '3000' },
                  { label: '₹3K–₹10K', min: '3000', max: '10000' },
                  { label: '₹10,000+', min: '10000', max: '' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinPrice(preset.min);
                      setMaxPrice(preset.max);
                      setPage(1);
                    }}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                      minPrice === preset.min && maxPrice === preset.max
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Minimum Rating
              </label>
              <select
                value={minRating}
                onChange={(e) => {
                  setMinRating(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="">Any Rating</option>
                <option value="4">4.0★ & up</option>
                <option value="4.5">4.5★ & up</option>
              </select>
            </div>

            {/* Availability */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => {
                    setInStock(e.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                In Stock Only
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => {
                    setFeatured(e.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Featured Items Only
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <LoadingSpinner label="Searching catalogue..." />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try clearing your price range or search terms to see more items."
              actionLabel="Reset All Filters"
              onAction={clearFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(nextPage) => setPage(nextPage)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
