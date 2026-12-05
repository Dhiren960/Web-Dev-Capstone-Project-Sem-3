import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Printer,
  XCircle,
  Truck,
  MapPin,
  CreditCard,
} from 'lucide-react';
import { orderService } from '../services/orderService';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getErrorMessage, resolveImageUrl } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmModal from '../components/common/ConfirmModal';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/common/StatusBadge';

const FULFILLMENT_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orderService.getOrderById(id);
      setOrder(res.order);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await orderService.cancelOrder(order._id, 'Cancelled by customer');
      setOrder(res.order);
      setCancelModalOpen(false);
      showToast('Order cancelled and stock restored.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading order details..." />;

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-900">Order not found</h2>
        <Link to="/orders" className="mt-4 inline-block text-sm font-semibold text-brand-600">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const currentStepIdx = FULFILLMENT_STEPS.indexOf(order.orderStatus);
  const canCancel = ['Placed', 'Confirmed'].includes(order.orderStatus);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>

          {order.paymentStatus !== 'paid' &&
            order.paymentMethod !== 'cod' &&
            order.orderStatus !== 'Cancelled' && (
              <Link
                to={`/payment/${order._id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <CreditCard className="h-4 w-4" />
                Complete Payment
              </Link>
            )}

          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" />
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Order Receipt & Tracking</p>
            <h1 className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Placed on {new Date(order.createdAt).toLocaleString()}
              {order.trackingNumber && ` • Tracking: ${order.trackingNumber}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>

        {/* Visual Progress Stepper */}
        {order.orderStatus === 'Cancelled' ? (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center gap-3 text-rose-800">
            <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <p className="text-sm font-semibold">
              This order was cancelled. Inventory has been returned to stock.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-4 gap-2">
            {FULFILLMENT_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div key={step} className="relative flex flex-col items-center text-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold ${
                      reached
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-slate-200 bg-white text-slate-400'
                    }`}
                  >
                    {reached ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span
                    className={`mt-2 text-xs font-bold ${
                      reached ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Items & Breakdown */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">Items Ordered</h2>
            <div className="divide-y divide-slate-100">
              {order.itemsSnapshot.map((item, idx) => (
                <div key={idx} className="flex items-center gap-4 py-3.5">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="h-16 w-20 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1.5"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-sm font-bold text-slate-900 hover:text-brand-600"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      SKU: {item.sku} • Qty: {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                    {(item.selectedColor || item.selectedSize) && (
                      <p className="text-xs text-slate-500">
                        {item.selectedColor} {item.selectedSize ? `• ${item.selectedSize}` : ''}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 mb-4">
              <Truck className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">Status Timeline</h2>
            </div>
            <div className="space-y-4 border-l-2 border-slate-200 ml-2.5 pl-5">
              {[...(order.statusHistory || [])].reverse().map((event, idx) => (
                <div key={idx} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" />
                  <p className="text-sm font-bold text-slate-900">{event.status}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{event.note}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(event.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Address & Totals */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="h-4 w-4 text-brand-600" />
              <h2 className="text-sm font-bold text-slate-900">Shipping Address</h2>
            </div>
            <div className="text-xs text-slate-600 space-y-1 leading-relaxed">
              <p className="text-sm font-bold text-slate-900">{order.addressSnapshot?.fullName}</p>
              <p>
                {order.addressSnapshot?.street}
                {order.addressSnapshot?.apartment ? `, ${order.addressSnapshot.apartment}` : ''}
              </p>
              <p>
                {order.addressSnapshot?.city}, {order.addressSnapshot?.state}{' '}
                {order.addressSnapshot?.postalCode}
              </p>
              <p>{order.addressSnapshot?.country}</p>
              <p className="pt-1 font-medium">Phone: {order.addressSnapshot?.phone}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Payment & Totals</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <dt>Payment Method</dt>
                <dd className="font-semibold uppercase text-slate-900">{order.paymentMethod}</dd>
              </div>
              {order.paymentReference && (
                <div className="flex justify-between text-slate-600">
                  <dt>Test Ref</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {order.paymentReference}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-slate-600 pt-2 border-t border-slate-100">
                <dt>Subtotal</dt>
                <dd className="font-semibold text-slate-900">
                  {formatCurrency(order.totals?.subtotal)}
                </dd>
              </div>
              {order.totals?.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount ({order.totals.couponCode})</dt>
                  <dd className="font-bold">-{formatCurrency(order.totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <dt>Shipping</dt>
                <dd className="font-semibold text-slate-900">
                  {order.totals?.shippingFee === 0
                    ? 'Free'
                    : formatCurrency(order.totals?.shippingFee)}
                </dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>GST (18%)</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(order.totals?.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-900">
                <dt>Grand Total</dt>
                <dd>{formatCurrency(order.totals?.grandTotal)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={handleCancelOrder}
        loading={cancelling}
        title="Cancel Order"
        message={`Are you sure you want to cancel order ${order.orderNumber}? Stock will be returned and test payment marked refunded if already paid.`}
        confirmLabel="Yes, Cancel Order"
      />
    </div>
  );
}
