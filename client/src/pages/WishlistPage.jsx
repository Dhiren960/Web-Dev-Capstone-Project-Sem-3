import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency, resolveImageUrl } from '../services/api';
import EmptyState from '../components/common/EmptyState';

export default function WishlistPage() {
  const { wishlist, addToCart, toggleWishlist } = useStore();

  const handleMoveToCart = async (product) => {
    const ok = await addToCart(product, 1);
    if (ok) {
      await toggleWishlist(product._id);
    }
  };

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save your favorite gadgets, gear, and home essentials here for easy checkout later."
          actionLabel="Discover Products"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-3xl font-extrabold text-slate-900">Saved Wishlist</h1>
        <p className="mt-1 text-sm text-slate-500">
          {wishlist.length} item{wishlist.length === 1 ? '' : 's'} saved
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {wishlist.map((product) => (
          <div
            key={product._id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            <Link
              to={`/products/${product.slug || product._id}`}
              className="aspect-[4/3] bg-slate-100 p-4"
            >
              <img
                src={resolveImageUrl(product.images?.[0])}
                alt={product.name}
                className="h-full w-full object-contain"
              />
            </Link>
            <div className="flex flex-1 flex-col p-4">
              <Link
                to={`/products/${product.slug || product._id}`}
                className="text-base font-bold text-slate-900 hover:text-brand-600 line-clamp-2"
              >
                {product.name}
              </Link>
              <p className="mt-2 text-lg font-extrabold text-slate-900">
                {formatCurrency(product.price)}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </p>

              <div className="mt-auto pt-4 flex items-center gap-2">
                <button
                  type="button"
                  disabled={product.stock < 1}
                  onClick={() => handleMoveToCart(product)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-500"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Move to Cart
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product._id)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
