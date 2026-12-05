import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  Tag,
  Plus,
  Edit3,
  Trash2,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Search,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { productService } from '../services/productService';
import { orderService } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getErrorMessage, resolveImageUrl } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import ConfirmModal from '../components/common/ConfirmModal';
import ProductFormModal from '../components/common/ProductFormModal';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/common/StatusBadge';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products & Stock', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'users', label: 'Users & Coupons', icon: Users },
];

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);

  // Filters
  const [productSearch, setProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', icon: 'Package' });

  // Order status modal
  const [statusModalOrder, setStatusModalOrder] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'Confirmed', trackingNumber: '', note: '' });

  // Coupon modal
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 999,
    maxDiscountAmount: 1000,
  });

  // Delete / Confirm modal
  const [confirmState, setConfirmState] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [anaRes, prodRes, catRes, ordRes, usrRes, cpnRes] = await Promise.all([
        adminService.getAnalytics(),
        productService.getProducts({ status: 'all', limit: 100 }),
        productService.getCategories({ includeInactive: 'true' }),
        adminService.getAllOrders({ limit: 50 }),
        adminService.getUsers(),
        adminService.getCoupons(),
      ]);
      setAnalytics(anaRes.analytics);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setOrders(ordRes.orders || []);
      setUsers(usrRes.users || []);
      setCoupons(cpnRes.coupons || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await productService.updateCategory(editingCat._id, catForm);
        showToast('Category updated.', 'success');
      } else {
        await productService.createCategory(catForm);
        showToast('Category created.', 'success');
      }
      setCatModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleUpdateOrderStatus = async (e) => {
    e.preventDefault();
    if (!statusModalOrder) return;
    try {
      await orderService.updateStatus(statusModalOrder._id, statusForm);
      showToast(`Order ${statusModalOrder.orderNumber} updated to ${statusForm.status}.`, 'success');
      setStatusModalOrder(null);
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await adminService.createCoupon(couponForm);
      showToast('Promo coupon created.', 'success');
      setCouponModalOpen(false);
      setCouponForm({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: 15,
        minOrderAmount: 999,
        maxDiscountAmount: 1000,
      });
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmState) return;
    try {
      if (confirmState.type === 'deleteProduct') {
        await productService.deleteProduct(confirmState.id);
        showToast('Product deleted.', 'info');
      } else if (confirmState.type === 'deleteCategory') {
        await productService.deleteCategory(confirmState.id);
        showToast('Category deleted.', 'info');
      } else if (confirmState.type === 'toggleUser') {
        await adminService.updateUser(confirmState.id, { isActive: confirmState.nextActive });
        showToast(
          confirmState.nextActive ? 'User account reactivated.' : 'User account suspended.',
          'info'
        );
      } else if (confirmState.type === 'deleteCoupon') {
        await adminService.deleteCoupon(confirmState.id);
        showToast('Coupon deleted.', 'info');
      }
      setConfirmState(null);
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setConfirmState(null);
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      !productSearch.trim() ||
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.sku?.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.addressSnapshot?.fullName?.toLowerCase().includes(q) ||
      o.userId?.email?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  if (loading) return <LoadingSpinner fullScreen label="Loading Admin Console..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Store Administration
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Admin Console</h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setProductModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                <span>Total Revenue</span>
                <DollarSign className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {formatCurrency(analytics.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Avg order: {formatCurrency(analytics.avgOrderValue)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                <span>Total Orders</span>
                <ShoppingCart className="h-5 w-5 text-brand-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">{analytics.totalOrders}</p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.ordersByStatus?.Placed || 0} awaiting confirmation
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                <span>Active Catalogue</span>
                <Package className="h-5 w-5 text-sky-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics.totalProducts}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {analytics.totalCategories} categories
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                <span>Registered Users</span>
                <TrendingUp className="h-5 w-5 text-amber-500" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics.totalCustomers + analytics.totalSellers}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.totalCustomers} customers • {analytics.totalSellers} sellers
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Fulfillment Breakdown */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-slate-900">Order Status Breakdown</h2>
              <div className="mt-5 space-y-3.5">
                {Object.entries(analytics.ordersByStatus || {}).map(([status, count]) => {
                  const pct = analytics.totalOrders
                    ? Math.round((count / analytics.totalOrders) * 100)
                    : 0;
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-700">{status}</span>
                        <span className="text-slate-900">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Low Stock Inventory Alerts */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  <h2 className="text-base font-bold text-slate-900">Low Stock Inventory Alerts</h2>
                </div>
              </div>
              {analytics.lowStockProducts?.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  All active products are well stocked!
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {analytics.lowStockProducts.map((p) => (
                    <div key={p._id} className="flex items-center justify-between py-3 gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveImageUrl(p.images?.[0])}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg bg-slate-100 object-contain p-1"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-500">SKU: {p.sku}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
                          {p.stock} left
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const full = products.find((item) => item._id === p._id) || p;
                            setEditingProduct(full);
                            setProductModalOpen(true);
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Restock
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search by product name or SKU..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {filteredProducts.length} products
            </span>
          </div>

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
                  {filteredProducts.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(p.images?.[0])}
                            alt={p.name}
                            className="h-11 w-12 rounded-lg bg-slate-100 object-contain p-1"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-400">
                              SKU: {p.sku} • Seller: {p.sellerId?.storeName || p.sellerId?.name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{p.categoryId?.name || '—'}</td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatCurrency(p.price)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`font-bold ${
                            p.stock <= (p.lowStockThreshold || 5)
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize">
                          {p.status}
                        </span>
                        {p.isFeatured && (
                          <span className="ml-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                            Featured
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(p);
                            setProductModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              type: 'deleteProduct',
                              id: p._id,
                              title: 'Delete Product',
                              message: `Delete "${p.name}"? This will also remove it from customer carts and wishlists.`,
                              confirmLabel: 'Delete Product',
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditingCat(null);
                setCatForm({ name: '', description: '', icon: 'Package' });
                setCatModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{cat.name}</h3>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                      {cat.productCount || 0} items
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">{cat.description || 'No description'}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">/{cat.slug}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat);
                        setCatForm({
                          name: cat.name,
                          description: cat.description || '',
                          icon: cat.icon || 'Package',
                        });
                        setCatModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          type: 'deleteCategory',
                          id: cat._id,
                          title: 'Delete Category',
                          message: `Delete category "${cat.name}"? Only empty categories with 0 products can be deleted.`,
                          confirmLabel: 'Delete Category',
                        })
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order # or customer..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setOrderStatusFilter(s)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${
                    orderStatusFilter === s
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5">Order #</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5">Fulfillment</th>
                    <th className="px-5 py-3.5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                        <Link to={`/orders/${ord._id}`} className="hover:text-brand-600">
                          {ord.orderNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {ord.addressSnapshot?.fullName || ord.userId?.name}
                        </p>
                        <p className="text-xs text-slate-400">{ord.userId?.email}</p>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatCurrency(ord.totals?.grandTotal)}
                      </td>
                      <td className="px-5 py-3.5">
                        <PaymentStatusBadge status={ord.paymentStatus} />
                      </td>
                      <td className="px-5 py-3.5">
                        <OrderStatusBadge status={ord.orderStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setStatusModalOrder(ord);
                            setStatusForm({
                              status: ord.orderStatus,
                              trackingNumber: ord.trackingNumber || '',
                              note: '',
                            });
                          }}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          Update Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: USERS & COUPONS */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Users */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Platform Users ({users.length})</h2>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => {
                      const isSelf = u._id === currentUser?._id;
                      return (
                        <tr key={u._id}>
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{u.name}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              disabled={isSelf}
                              value={u.role}
                              onChange={async (e) => {
                                try {
                                  await adminService.updateUser(u._id, { role: e.target.value });
                                  showToast('User role updated.', 'success');
                                  loadAll();
                                } catch (err) {
                                  showToast(getErrorMessage(err), 'error');
                                }
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold capitalize disabled:opacity-60"
                            >
                              <option value="customer">customer</option>
                              <option value="seller">seller</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                u.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {u.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    type: 'toggleUser',
                                    id: u._id,
                                    nextActive: !u.isActive,
                                    title: u.isActive ? 'Suspend User' : 'Reactivate User',
                                    message: u.isActive
                                      ? `Suspend ${u.email}? They will no longer be able to log in.`
                                      : `Restore account access for ${u.email}?`,
                                    confirmLabel: u.isActive ? 'Suspend' : 'Activate',
                                  })
                                }
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {u.isActive ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Coupons */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Promo Coupons ({coupons.length})</h2>
              <button
                type="button"
                onClick={() => setCouponModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add Coupon
              </button>
            </div>

            <div className="space-y-3">
              {coupons.map((cpn) => (
                <div
                  key={cpn._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-brand-600" />
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        {cpn.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          cpn.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {cpn.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {cpn.discountType === 'percentage'
                        ? `${cpn.discountValue}% off`
                        : `${formatCurrency(cpn.discountValue)} off`}{' '}
                      • Min order {formatCurrency(cpn.minOrderAmount)} • Used {cpn.usedCount}x
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminService.toggleCoupon(cpn._id);
                        loadAll();
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                    >
                      {cpn.isActive ? 'Pause' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          type: 'deleteCoupon',
                          id: cpn._id,
                          title: 'Delete Coupon',
                          message: `Delete promo code ${cpn.code}?`,
                          confirmLabel: 'Delete',
                        })
                      }
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ProductFormModal
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        product={editingProduct}
        categories={categories}
        isAdmin
        onSaved={loadAll}
      />

      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add New Category'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Icon</label>
            <select
              value={catForm.icon}
              onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="Package">Package</option>
              <option value="Headphones">Headphones</option>
              <option value="Laptop">Laptop</option>
              <option value="Home">Home</option>
              <option value="ShoppingBag">ShoppingBag</option>
              <option value="Compass">Compass</option>
              <option value="Watch">Watch</option>
              <option value="BookOpen">BookOpen</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(statusModalOrder)}
        onClose={() => setStatusModalOrder(null)}
        title={`Update Order ${statusModalOrder?.orderNumber || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdateOrderStatus} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Fulfillment Status *
            </label>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Tracking Number (Optional)
            </label>
            <input
              type="text"
              value={statusForm.trackingNumber}
              onChange={(e) => setStatusForm({ ...statusForm, trackingNumber: e.target.value })}
              placeholder="e.g. EM-EXP-882910"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Timeline Note
            </label>
            <input
              type="text"
              value={statusForm.note}
              onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })}
              placeholder="e.g. Dispatched via express courier"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStatusModalOrder(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white"
            >
              Update Order
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={couponModalOpen}
        onClose={() => setCouponModalOpen(false)}
        title="Create Promo Coupon"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateCoupon} className="space-y-3">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Code *</label>
            <input
              type="text"
              required
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              placeholder="DIWALI15"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Description
            </label>
            <input
              type="text"
              value={couponForm.description}
              onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
              placeholder="15% off orders above ₹1,500"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Type</label>
              <select
                value={couponForm.discountType}
                onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Value *
              </label>
              <input
                type="number"
                required
                min="1"
                value={couponForm.discountValue}
                onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Min Order (₹)
              </label>
              <input
                type="number"
                min="0"
                value={couponForm.minOrderAmount}
                onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Max Discount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={couponForm.maxDiscountAmount}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, maxDiscountAmount: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setCouponModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white"
            >
              Create Coupon
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={executeConfirmAction}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
      />
    </div>
  );
}
