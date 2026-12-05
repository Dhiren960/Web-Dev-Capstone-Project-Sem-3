import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Plus, Tag, ShieldCheck, ArrowRight, Check } from 'lucide-react';
import { authService } from '../services/authService';
import { orderService } from '../services/orderService';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getErrorMessage, resolveImageUrl } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function CheckoutPage() {
  const { cart, refreshCart } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    street: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: true,
  });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [previewTotals, setPreviewTotals] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('mock_upi');
  const [notes, setNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const res = await authService.getAddresses();
        const list = res.addresses || [];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def._id);
        } else {
          setShowNewAddressForm(true);
        }
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setLoadingAddresses(false);
      }
    };
    loadAddresses();
  }, [showToast]);

  const subtotal = Number(cart.subtotal || 0);
  const discount = previewTotals?.discount || 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    previewTotals?.shippingFee !== undefined
      ? previewTotals.shippingFee
      : discountedSubtotal >= 999 || discountedSubtotal === 0
      ? 0
      : 79;
  const tax =
    previewTotals?.tax !== undefined
      ? previewTotals.tax
      : Math.round(discountedSubtotal * 0.18);
  const grandTotal =
    previewTotals?.grandTotal !== undefined
      ? previewTotals.grandTotal
      : Math.round(discountedSubtotal + shippingFee + tax);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setValidatingCoupon(true);
    try {
      const res = await orderService.validateCoupon(couponInput.trim());
      setAppliedCoupon(res.coupon);
      setPreviewTotals(res.totals);
      showToast(res.message, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      setPreviewTotals(null);
      showToast(getErrorMessage(err), 'error');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await authService.createAddress(newAddress);
      setAddresses((prev) => [res.address, ...prev]);
      setSelectedAddressId(res.address._id);
      setShowNewAddressForm(false);
      setNewAddress({
        label: 'Home',
        fullName: '',
        phone: '',
        street: '',
        apartment: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
      showToast('Shipping address saved and selected.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast('Please select or save a delivery address.', 'warning');
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await orderService.createOrder({
        addressId: selectedAddressId,
        couponCode: appliedCoupon?.code || '',
        paymentMethod,
        notes,
      });

      await refreshCart();
      const order = res.order;

      if (paymentMethod === 'cod') {
        showToast('Cash on Delivery order placed!', 'success');
        navigate(`/orders/${order._id}/confirmation`);
      } else {
        navigate(`/payment/${order._id}`);
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loadingAddresses) return <LoadingSpinner fullScreen label="Preparing checkout..." />;

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="mt-2 text-sm text-slate-500">Add products to your cart before checking out.</p>
        <Link
          to="/products"
          className="mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-3xl font-extrabold text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Select an Indian delivery address, apply promo codes, and proceed to sandbox payment.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Address & Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Address */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-brand-600" />
                <h2 className="text-lg font-bold text-slate-900">1. Delivery Address</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewAddressForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {showNewAddressForm ? 'Cancel' : 'Add New Address'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr._id;
                  return (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr._id)}
                      className={`text-left rounded-xl border p-4 transition relative ${
                        selected
                          ? 'border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {addr.label}
                        </span>
                        {selected && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm font-bold text-slate-900">{addr.fullName}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {addr.street}
                        {addr.apartment ? `, ${addr.apartment}` : ''}
                      </p>
                      <p className="text-xs text-slate-600">
                        {addr.city}, {addr.state} - {addr.postalCode}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{addr.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {showNewAddressForm && (
              <form
                onSubmit={handleSaveNewAddress}
                className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  New Indian Delivery Address
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Full Name (e.g. Priya Nair) *"
                    value={newAddress.fullName}
                    onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Mobile (+91 98765 43210) *"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="House / Flat No., Building, Street *"
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Locality / Landmark (Optional)"
                    value={newAddress.apartment}
                    onChange={(e) => setNewAddress({ ...newAddress, apartment: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <select
                    value={newAddress.label}
                    onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Home">Label: Home</option>
                    <option value="Work">Label: Work / Office</option>
                    <option value="Other">Label: Other</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="City (e.g. Bengaluru) *"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="State (e.g. Karnataka) *"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="PIN Code (e.g. 560038) *"
                    value={newAddress.postalCode}
                    onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Country *"
                    value={newAddress.country}
                    onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600"
                >
                  Save & Select Address
                </button>
              </form>
            )}
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">2. Payment Method (Demo Sandbox)</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              All UPI & Card payments run inside EasyMart&apos;s test-mode simulator — real banking or card numbers are never requested.
            </p>

            <div className="mt-4 space-y-2.5">
              {[
                {
                  id: 'mock_upi',
                  title: 'Simulated UPI (GPay / PhonePe / Paytm)',
                  desc: 'Test instant UPI QR/ID payment flow in demo sandbox',
                },
                {
                  id: 'mock_card',
                  title: 'Simulated RuPay / Visa / Mastercard',
                  desc: 'Proceed to instant demo card payment gateway simulator',
                },
                {
                  id: 'cod',
                  title: 'Cash on Delivery (Pay at Doorstep)',
                  desc: 'Pay in cash or UPI upon delivery across India',
                },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                    paymentMethod === m.id
                      ? 'border-brand-600 bg-brand-50/40'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id)}
                    className="mt-1 text-brand-600"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{m.title}</p>
                    <p className="text-xs text-slate-500">{m.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Delivery Note (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Call on arrival or leave with security guard"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Right: Order Summary & Coupon */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Order Review</h2>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 pr-1">
              {cart.items.map((item) => (
                <div key={item._id} className="flex items-center gap-3 py-3">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="h-12 w-14 rounded-lg bg-slate-50 object-contain p-1"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      Qty: {item.quantity}
                      {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                      {item.selectedSize ? ` • ${item.selectedSize}` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            {/* Promo Code */}
            <form onSubmit={handleApplyCoupon} className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Promo Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="WELCOME10 / FLAT500"
                    className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm font-mono uppercase"
                  />
                </div>
                <button
                  type="submit"
                  disabled={validatingCoupon}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {validatingCoupon ? 'Checking...' : 'Apply'}
                </button>
              </div>
              {appliedCoupon && (
                <p className="mt-1.5 text-xs font-semibold text-emerald-700">
                  Applied {appliedCoupon.code}: {appliedCoupon.description}
                </p>
              )}
            </form>

            {/* Totals Breakdown */}
            <dl className="space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Promo Discount ({appliedCoupon?.code})</dt>
                  <dd className="font-bold">-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <dt>Delivery Charges</dt>
                <dd className="font-semibold text-slate-900">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-600">Free</span>
                  ) : (
                    formatCurrency(shippingFee)
                  )}
                </dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>GST (18%)</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-extrabold text-slate-900">
                <dt>Grand Total</dt>
                <dd>{formatCurrency(grandTotal)}</dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={placingOrder || !selectedAddressId}
              onClick={handlePlaceOrder}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition disabled:opacity-60"
            >
              {placingOrder
                ? 'Validating Stock & Creating Order...'
                : paymentMethod === 'cod'
                ? 'Place Cash on Delivery Order'
                : 'Continue to Mock Payment'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
