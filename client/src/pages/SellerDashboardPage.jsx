import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Package, DollarSign, AlertTriangle, Edit3, Trash2, Store } from 'lucide-react';
import { productService } from '../services/productService';
import { orderService } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getErrorMessage, resolveImageUrl } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ProductFormModal from '../components/common/ProductFormModal';
import ConfirmModal from '../components/common/ConfirmModal';
import { OrderStatusBadge } from '../components/common/StatusBadge';

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, catRes] = await Promise.all([
        productService.getMySellerProducts(),
        orderService.getSellerOrders(),
        productService.getCategories(),
      ]);
      setProducts(prodRes.products || []);
      setOrders(ordRes.orders || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteProduct = async () => {
    if (!deleteId) return;
    try {
      await productService.deleteProduct(deleteId);
      setDeleteId(null);
      showToast('Product deleted.', 'info');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.sellerSubtotal || 0), 0);
  const lowStockCount = products.filter(
    (p) => p.status === 'active' && p.stock <= (p.lowStockThreshold || 5)
  ).length;

  if (loading) return <LoadingSpinner fullScreen label="Loading Seller Studio..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Store className="h-4 w-4" />
            Seller Studio
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            {user?.storeName || `${user?.name}'s Storefront`}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your product listings, inventory levels, and customer orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add New Product
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">My Products</span>
            <Package className="h-5 w-5 text-brand-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{products.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Seller Sales</span>
            <DollarSign className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {formatCurrency(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Low Stock Alerts</span>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{lowStockCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'products' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          My Products ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'orders' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Store Orders ({orders.length})
        </button>
      </div>

      {tab === 'products' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      You haven&apos;t added any products yet. Click &quot;Add New Product&quot; to begin.
                    </td>
                  </tr>
                ) : (
                  products.map((prod) => (
                    <tr key={prod._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(prod.images?.[0])}
                            alt={prod.name}
                            className="h-11 w-12 rounded-lg bg-slate-100 object-contain p-1"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{prod.name}</p>
                            <p className="text-xs text-slate-400">SKU: {prod.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {prod.categoryId?.name || '—'}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatCurrency(prod.price)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`font-bold ${
                            prod.stock <= (prod.lowStockThreshold || 5)
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {prod.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                          {prod.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(prod);
                            setFormOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(prod._id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No customer orders for your products yet.
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-extrabold text-slate-900">
                      {ord.orderNumber}
                    </span>
                    <OrderStatusBadge status={ord.orderStatus} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Customer: {ord.userId?.name || ord.addressSnapshot?.fullName} •{' '}
                    {ord.sellerItems.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-base font-extrabold text-slate-900">
                    {formatCurrency(ord.sellerSubtotal)}
                  </span>
                  <Link
                    to={`/orders/${ord._id}`}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    View Order
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <ProductFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        product={editingProduct}
        categories={categories}
        isAdmin={user?.role === 'admin'}
        onSaved={loadData}
      />

      <ConfirmModal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDeleteProduct}
        title="Delete Product"
        message="Are you sure you want to permanently delete this product?"
        confirmLabel="Delete Product"
      />
    </div>
  );
}
