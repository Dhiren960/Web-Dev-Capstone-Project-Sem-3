import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ShoppingCart,
  Heart,
  CheckCircle2,
  Package,
  Store,
  Trash2,
  Minus,
  Plus,
  ChevronRight,
  Truck,
  Zap,
} from 'lucide-react';
import { productService } from '../services/productService';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getErrorMessage, resolveImageUrl } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StarRating from '../components/common/StarRating';
import ConfirmModal from '../components/common/ConfirmModal';

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [distribution, setDistribution] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deleteReviewId, setDeleteReviewId] = useState(null);

  const loadProductAndReviews = useCallback(async () => {
    setLoading(true);
    try {
      const prodRes = await productService.getProduct(idOrSlug);
      const prod = prodRes.product;
      setProduct(prod);
      setActiveImage(0);
      setSelectedColor(prod.colors?.[0] || '');
      setSelectedSize(prod.sizes?.[0] || '');
      setQuantity(1);

      const revRes = await productService.getReviews(prod._id);
      setReviews(revRes.reviews || []);
      setDistribution(revRes.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
    } catch (err) {
      setProduct(null);
      showToast(getErrorMessage(err, 'Product not found.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [idOrSlug, showToast]);

  useEffect(() => {
    loadProductAndReviews();
  }, [loadProductAndReviews]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Please write a review comment.', 'warning');
      return;
    }
    setSubmittingReview(true);
    try {
      await productService.createReview(product._id, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      showToast('Review submitted!', 'success');
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      await loadProductAndReviews();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!deleteReviewId) return;
    try {
      await productService.deleteReview(deleteReviewId);
      showToast('Review removed.', 'info');
      setDeleteReviewId(null);
      await loadProductAndReviews();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading product details..." />;

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Product Not Found</h2>
        <p className="mt-2 text-sm text-slate-600">
          This product may have been removed or is currently unavailable.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Browse Catalogue
        </Link>
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0 ? product.images : ['/products/placeholder.svg'];
  const wishlisted = isWishlisted(product._id);
  const hasDiscount =
    product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link to="/" className="hover:text-brand-600">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/products" className="hover:text-brand-600">
          Products
        </Link>
        {product.categoryId && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to={`/category/${product.categoryId.slug}`} className="hover:text-brand-600">
              {product.categoryId.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-slate-900 font-semibold">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
            <img
              src={resolveImageUrl(images[activeImage])}
              alt={product.name}
              className="h-full w-full object-contain rounded-xl"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1.5 transition ${
                    idx === activeImage
                      ? 'border-brand-600 ring-2 ring-brand-600/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={resolveImageUrl(img)}
                    alt={`${product.name} preview ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase Panel */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
            <span>{product.brand || 'EasyMart'}</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">SKU: {product.sku}</span>
          </div>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <StarRating rating={product.averageRating} count={product.ratingCount} size="md" />
            <span className="text-xs font-semibold text-slate-500">
              {product.soldCount || 0} sold
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg font-medium text-slate-400 line-through">
                  MRP {formatCurrency(product.compareAtPrice)}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                  Save {formatCurrency(product.compareAtPrice - product.price)}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Exclusive of 18% GST at checkout • Free Pan-India delivery on orders ₹999+
          </p>

          <div className="mt-4">
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                In Stock ({product.stock} available)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
                Currently Out of Stock
              </span>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-600">{product.description}</p>

          {/* Variant Selectors */}
          {product.colors?.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Color: <span className="text-slate-900">{selectedColor}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                      selectedColor === c
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes?.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Edition / Size: <span className="text-slate-900">{selectedSize}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                      selectedSize === s
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-slate-900">{quantity}</span>
              <button
                type="button"
                disabled={quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                className="p-3 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock < 1}
              onClick={() => addToCart(product, quantity, selectedColor, selectedSize)}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="h-4 w-4" />
              {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
            </button>

            <button
              type="button"
              disabled={product.stock < 1}
              onClick={async () => {
                const ok = await addToCart(product, quantity, selectedColor, selectedSize);
                if (ok) {
                  navigate(isAuthenticated ? '/checkout' : '/login', {
                    state: !isAuthenticated ? { from: { pathname: '/checkout' } } : undefined,
                  });
                }
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <Zap className="h-4 w-4" />
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product._id)}
              className={`inline-flex items-center justify-center rounded-xl border px-4 py-3.5 transition ${
                wishlisted
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-rose-500' : ''}`} />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
            <Truck className="h-4 w-4 text-brand-600 shrink-0" />
            <span>
              Estimated Pan-India Dispatch: <strong>2–4 business days</strong> (Bengaluru, Mumbai, Delhi NCR &amp; all major cities).
            </span>
          </div>

          {/* Seller Info */}
          {product.sellerId && (
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Sold & fulfilled by</p>
                <p className="text-sm font-bold text-slate-900">
                  {product.sellerId.storeName || product.sellerId.name}
                </p>
              </div>
            </div>
          )}

          {/* Specs Table */}
          {product.specs?.length > 0 && (
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 flex items-center gap-2">
                <Package className="h-4 w-4 text-brand-600" />
                <h3 className="text-sm font-bold text-slate-900">Technical Specifications</h3>
              </div>
              <dl className="divide-y divide-slate-100">
                {product.specs.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-3 px-4 py-2.5 text-sm">
                    <dt className="font-medium text-slate-500">{spec.key}</dt>
                    <dd className="col-span-2 font-semibold text-slate-900">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews & Ratings Section */}
      <section className="mt-14 border-t border-slate-200 pt-10">
        <h2 className="text-2xl font-extrabold text-slate-900">Customer Reviews</h2>
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Summary & Form */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-4">
                <span className="text-4xl font-extrabold text-slate-900">
                  {Number(product.averageRating || 0).toFixed(1)}
                </span>
                <div>
                  <StarRating rating={product.averageRating} size="md" />
                  <p className="mt-1 text-xs text-slate-500">
                    Based on {product.ratingCount || 0} review(s)
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const cnt = distribution[star] || 0;
                  const pct = product.ratingCount ? Math.round((cnt / product.ratingCount) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-8 font-semibold text-slate-700">{star}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-slate-500">{cnt}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {isAuthenticated ? (
              <form
                onSubmit={handleReviewSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <h3 className="text-base font-bold text-slate-900">Write a Review</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Your Rating
                  </label>
                  <StarRating
                    rating={reviewRating}
                    size="lg"
                    interactive
                    onChange={setReviewRating}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Review Headline
                  </label>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Review Comment *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share what you liked or what could be improved..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 transition disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Have you tried this product?
                </p>
                <Link
                  to="/login"
                  className="mt-3 inline-flex rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Sign In to Write a Review
                </Link>
              </div>
            )}
          </div>

          {/* Review List */}
          <div className="lg:col-span-8 space-y-4">
            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No reviews yet. Be the first to review this product!
              </div>
            ) : (
              reviews.map((rev) => {
                const canDelete =
                  user && (user._id === rev.userId?._id || user.role === 'admin');
                return (
                  <div
                    key={rev._id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {rev.userId?.name || 'Customer'}
                          </span>
                          {rev.isVerifiedPurchase && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                              Verified Purchase
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-3">
                          <StarRating rating={rev.rating} />
                          <span className="text-xs text-slate-400">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteReviewId(rev._id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete review"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {rev.title && (
                      <h4 className="mt-3 text-sm font-bold text-slate-900">{rev.title}</h4>
                    )}
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={Boolean(deleteReviewId)}
        onClose={() => setDeleteReviewId(null)}
        onConfirm={handleDeleteReview}
        title="Delete Review"
        message="Are you sure you want to delete this review?"
        confirmLabel="Delete Review"
      />
    </div>
  );
}
