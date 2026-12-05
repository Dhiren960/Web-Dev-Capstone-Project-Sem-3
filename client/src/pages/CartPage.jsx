import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, resolveImageUrl } from '../services/api';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';

export default function CartPage() {
  const { cart, updateCartQty, removeFromCart, clearCart } = useStore();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [clearModalOpen, setClearModalOpen] = useState(false);

  const subtotal = Number(cart.subtotal || 0);
  const freeShippingThreshold = 999;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const estimatedShipping = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 79;
  const estimatedTax = Math.round(subtotal * 0.18);
  const estimatedTotal = Math.round(subtotal + estimatedShipping + estimatedTax);

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <EmptyState
          icon={ShoppingCart}
          title="Your shopping cart is empty"
          description="Explore electronics, 5G phones, home appliances, and fashion to add items to your cart."
          actionLabel="Explore Products"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Shopping Cart</h1>
          <p className="mt-1 text-sm text-slate-500">
            {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'} ready for checkout
          </p>
        </div>
        <button
          type="button"
          onClick={() => setClearModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Cart
        </button>
      </div>

      {/* Free Shipping Bar */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Truck className="h-4 w-4" />
        </div>
        <div className="flex-1">
          {remainingForFreeShipping > 0 ? (
            <p className="text-xs font-semibold text-slate-700">
              Add{' '}
              <span className="font-bold text-brand-600">
                {formatCurrency(remainingForFreeShipping)}
              </span>{' '}
              more to unlock <span className="font-bold">Free Pan-India Express Delivery</span>!
            </p>
          ) : (
            <p className="text-xs font-bold text-emerald-700">
              You&apos;ve unlocked Free Pan-India Express Delivery on this order!
            </p>
          )}
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-600 transition-all"
              style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <Link
                to={`/products/${item.slug || item.productId}`}
                className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-50 p-2"
              >
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${item.slug || item.productId}`}
                  className="text-base font-bold text-slate-900 hover:text-brand-600 line-clamp-1"
                >
                  {item.name}
                </Link>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
                  {item.selectedColor && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
                      Color: {item.selectedColor}
                    </span>
                  )}
                  {item.selectedSize && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
                      Size: {item.selectedSize}
                    </span>
                  )}
                  <span className="text-emerald-600 font-semibold">
                    {item.stock} in stock
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {formatCurrency(item.price)}{' '}
                  <span className="text-xs font-normal text-slate-400">each</span>
                </p>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item._id, item.quantity - 1)}
                    className="p-2 text-slate-600 hover:text-slate-900"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-slate-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.stock}
                    onClick={() => updateCartQty(item._id, item.quantity + 1)}
                    className="p-2 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="w-24 text-right">
                  <p className="text-base font-extrabold text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item._id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal ({cart.itemCount} items)</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Delivery Charges</dt>
                <dd className="font-semibold text-slate-900">
                  {estimatedShipping === 0 ? (
                    <span className="text-emerald-600">Free</span>
                  ) : (
                    formatCurrency(estimatedShipping)
                  )}
                </dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Estimated GST (18%)</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(estimatedTax)}</dd>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between text-base font-extrabold text-slate-900">
                <dt>Estimated Total</dt>
                <dd>{formatCurrency(estimatedTotal)}</dd>
              </div>
            </dl>

            <p className="text-xs text-slate-500">
              Promo codes (like <span className="font-semibold text-slate-700">WELCOME10</span> or{' '}
              <span className="font-semibold text-slate-700">FLAT500</span>) can be applied at
              checkout.
            </p>

            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  navigate('/login', { state: { from: { pathname: '/checkout' } } });
                } else {
                  navigate('/checkout');
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition"
            >
              {isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        onConfirm={async () => {
          await clearCart();
          setClearModalOpen(false);
        }}
        title="Clear Shopping Cart"
        message="Are you sure you want to remove all items from your cart?"
        confirmLabel="Clear Cart"
      />
    </div>
  );
}
