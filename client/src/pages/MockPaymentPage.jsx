import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, XCircle, CreditCard } from 'lucide-react';
import { orderService } from '../services/orderService';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function MockPaymentPage() {
  const { orderId } = useParams();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const loadOrder = async () => {
      try {
        const res = await orderService.getOrderById(orderId);
        setOrder(res.order);
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadOrder();
  }, [orderId, showToast]);

  const handlePayNow = async () => {
    setProcessing(true);
    try {
      const res = await orderService.mockPay(orderId, {
        outcome: 'success',
        method: order.paymentMethod,
      });
      setOrder(res.order);
      showToast('Payment confirmed!', 'success');
      navigate(`/orders/${orderId}/confirmation`, { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading payment checkout..." />;

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-900">Order not found</h2>
        <Link to="/orders" className="mt-4 inline-block text-sm font-semibold text-brand-600">
          Go to My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          <ShieldCheck className="h-4 w-4" />
          SECURE CHECKOUT
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          Complete Your Payment
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Confirm your payment details on the EasyMart website to finalize your order.
        </p>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Order Number</span>
            <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Method</span>
            <span className="font-semibold text-slate-900 uppercase">
              {order.paymentMethod === 'mock_upi'
                ? 'UPI (GPay / PhonePe / Paytm)'
                : 'Card (RuPay / Visa)'}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
            <span>Amount Payable</span>
            <span className="text-brand-600">{formatCurrency(order.totals?.grandTotal)}</span>
          </div>
        </div>

        {order.paymentStatus === 'failed' && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
            <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-900">Previous Payment Failed</p>
              <p className="text-xs text-rose-700 mt-0.5">
                Reference: {order.paymentReference}. Click &quot;Complete Payment&quot; below to retry.
              </p>
            </div>
          </div>
        )}

        {order.paymentStatus === 'paid' ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span className="text-sm font-bold">
                Payment completed (Ref: {order.paymentReference})
              </span>
            </div>
            <Link
              to={`/orders/${order._id}/confirmation`}
              className="block w-full rounded-xl bg-brand-600 py-3 text-center text-sm font-bold text-white hover:bg-brand-700"
            >
              View Order Confirmation
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={processing}
              onClick={handlePayNow}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-60"
            >
              <CreditCard className="h-4 w-4" />
              {processing ? 'Processing Payment...' : 'Complete Payment'}
            </button>

            <Link
              to={`/orders/${order._id}`}
              className="block pt-2 text-center text-xs font-semibold text-slate-500 hover:text-brand-600"
            >
              Pay Later from Order Details
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
