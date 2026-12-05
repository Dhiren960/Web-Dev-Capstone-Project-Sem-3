import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { orderService } from '../services/orderService';
import { formatCurrency } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/common/StatusBadge';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getOrderById(id)
      .then((res) => setOrder(res.order))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner fullScreen label="Loading order confirmation..." />;
  if (!order) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900">Order Confirmed!</h1>
        <p className="mt-2 text-sm text-slate-600">
          Thank you for shopping with EasyMart. Your order{' '}
          <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span> has been
          received.
        </p>

        <div className="mt-5 flex justify-center gap-2">
          <OrderStatusBadge status={order.orderStatus} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>

        <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-5 text-left space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Reference</span>
            <span className="font-mono font-semibold text-slate-900">
              {order.paymentReference || 'Cash on Delivery'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Deliver To</span>
            <span className="font-semibold text-slate-900 text-right">
              {order.addressSnapshot?.fullName}, {order.addressSnapshot?.city},{' '}
              {order.addressSnapshot?.state}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
            <span>Total Paid / Due</span>
            <span>{formatCurrency(order.totals?.grandTotal)}</span>
          </div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={`/orders/${order._id}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700"
          >
            <Package className="h-4 w-4" />
            Track Order Status
          </Link>
          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-6 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
