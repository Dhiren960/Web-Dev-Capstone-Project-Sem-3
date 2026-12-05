import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, CreditCard } from 'lucide-react';
import { orderService } from '../services/orderService';
import { formatCurrency, resolveImageUrl } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/common/StatusBadge';

const STATUS_TABS = ['all', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orderService.getMyOrders({ status: statusFilter, page, limit: 8 });
      setOrders(res.orders || []);
      setPagination(res.pagination || { page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">My Orders</h1>
          <p className="mt-1 text-sm text-slate-500">
            View order history, track shipments, and manage cancellations.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                statusFilter === tab
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Loading your orders..." />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders found"
            description="When you place an order, you can track its real-time status and shipment timeline here."
            actionLabel="Start Shopping"
            actionTo="/products"
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <p className="text-xs text-slate-500">Order Reference</p>
                      <p className="font-mono text-sm font-extrabold text-slate-900">
                        {order.orderNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Placed On</p>
                      <p className="text-sm font-semibold text-slate-800">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Total</p>
                      <p className="text-sm font-extrabold text-slate-900">
                        {formatCurrency(order.totals?.grandTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.orderStatus} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-x-auto">
                    {order.itemsSnapshot.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 shrink-0">
                        <img
                          src={resolveImageUrl(item.image)}
                          alt={item.name}
                          className="h-12 w-14 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1"
                        />
                        <div className="max-w-[160px]">
                          <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-500">Qty: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                    {order.itemsSnapshot.length > 3 && (
                      <span className="text-xs font-semibold text-slate-500">
                        +{order.itemsSnapshot.length - 3} more
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {order.paymentStatus !== 'paid' &&
                      order.paymentMethod !== 'cod' &&
                      order.orderStatus !== 'Cancelled' && (
                        <Link
                          to={`/payment/${order._id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Complete Mock Pay
                        </Link>
                      )}
                    <Link
                      to={`/orders/${order._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                    >
                      Track Order
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
