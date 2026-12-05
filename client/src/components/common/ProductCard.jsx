import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency, resolveImageUrl } from '../../services/api';

export default function ProductCard({ product }) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const wishlisted = isWishlisted(product._id);

  const hasDiscount =
    product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round(
        ((Number(product.compareAtPrice) - Number(product.price)) /
          Number(product.compareAtPrice)) *
          100
      )
    : 0;

  const isOutOfStock = product.stock <= 0;
  const isLowStock =
    product.stock > 0 && product.stock <= (product.lowStockThreshold || 5);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50 p-3">
        <Link to={`/products/${product.slug || product._id}`} className="block h-full w-full">
          <img
            src={resolveImageUrl(product.images?.[0])}
            alt={product.name}
            className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {hasDiscount && (
            <span className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {product.isFeatured && (
            <span className="rounded-lg bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              Bestseller
            </span>
          )}
          {isOutOfStock && (
            <span className="rounded-lg bg-slate-900/90 px-2 py-0.5 text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          )}
          {isLowStock && (
            <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
              Only {product.stock} left
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm backdrop-blur transition ${
            wishlisted
              ? 'border-rose-200 bg-rose-50 text-rose-600'
              : 'border-slate-200 bg-white/95 text-slate-500 hover:text-rose-600'
          }`}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-500' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
          <span className="truncate text-brand-600">
            {product.brand || product.categoryId?.name || 'EasyMart'}
          </span>
          {product.ratingCount > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200/80 shrink-0">
              {Number(product.averageRating || 0).toFixed(1)}
              <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
            </span>
          )}
        </div>

        <Link
          to={`/products/${product.slug || product._id}`}
          className="mt-1.5 line-clamp-2 text-sm font-bold text-slate-900 hover:text-brand-600 transition leading-snug"
        >
          {product.name}
        </Link>

        {product.categoryId?.name && (
          <p className="mt-1 text-xs text-slate-400 truncate">{product.categoryId.name}</p>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100 mt-4">
          <div className="flex flex-col">
            <span className="text-lg font-extrabold text-slate-900 leading-none">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span className="mt-1 text-xs font-medium text-slate-400 line-through">
                MRP {formatCurrency(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {isOutOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
