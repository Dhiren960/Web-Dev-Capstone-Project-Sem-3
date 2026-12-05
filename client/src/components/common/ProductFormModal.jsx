import { useEffect, useState } from 'react';
import { Upload, Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { productService } from '../../services/productService';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, resolveImageUrl } from '../../services/api';

const EMPTY_FORM = {
  name: '',
  brand: '',
  categoryId: '',
  price: '',
  compareAtPrice: '',
  stock: 10,
  lowStockThreshold: 5,
  sku: '',
  status: 'active',
  isFeatured: false,
  colorsText: '',
  sizesText: '',
  tagsText: '',
  description: '',
  images: ['/products/placeholder.svg'],
  specs: [],
};

export default function ProductFormModal({
  isOpen,
  onClose,
  product,
  categories = [],
  isAdmin = false,
  onSaved,
}) {
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (product) {
      setForm({
        name: product.name || '',
        brand: product.brand || '',
        categoryId: product.categoryId?._id || product.categoryId || categories[0]?._id || '',
        price: product.price ?? '',
        compareAtPrice: product.compareAtPrice || '',
        stock: product.stock ?? 0,
        lowStockThreshold: product.lowStockThreshold ?? 5,
        sku: product.sku || '',
        status: product.status || 'active',
        isFeatured: Boolean(product.isFeatured),
        colorsText: (product.colors || []).join(', '),
        sizesText: (product.sizes || []).join(', '),
        tagsText: (product.tags || []).join(', '),
        description: product.description || '',
        images: product.images?.length ? product.images : ['/products/placeholder.svg'],
        specs: product.specs?.length ? product.specs : [],
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        categoryId: categories[0]?._id || '',
      });
    }
    setImageUrlInput('');
  }, [isOpen, product, categories]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploading(true);
    try {
      const res = await productService.uploadImage(fd);
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images.filter((i) => i !== '/products/placeholder.svg'),
          res.url,
        ],
      }));
      showToast('Image uploaded successfully.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images.filter((i) => i !== '/products/placeholder.svg'),
        imageUrlInput.trim(),
      ],
    }));
    setImageUrlInput('');
  };

  const handleRemoveImage = (idx) => {
    setForm((prev) => {
      const next = prev.images.filter((_, i) => i !== idx);
      return { ...prev, images: next.length ? next : ['/products/placeholder.svg'] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        brand: form.brand,
        categoryId: form.categoryId,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : 0,
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold),
        sku: form.sku,
        status: form.status,
        isFeatured: isAdmin ? form.isFeatured : false,
        colors: form.colorsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        sizes: form.sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        tags: form.tagsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        description: form.description,
        images: form.images,
        specs: form.specs.filter((s) => s.key?.trim() && s.value?.trim()),
      };

      if (product) {
        await productService.updateProduct(product._id, payload);
        showToast('Product updated successfully.', 'success');
      } else {
        await productService.createProduct(payload);
        showToast('Product created successfully.', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? 'Edit Product' : 'Create New Product'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Product Name *
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Category *
            </label>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Brand
            </label>
            <input
              type="text"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="e.g. SoundCraft India"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Price (INR ₹) *
            </label>
            <input
              type="number"
              required
              min="1"
              step="1"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Compare-at MSRP (Optional)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.compareAtPrice}
              onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Stock Quantity *
            </label>
            <input
              type="number"
              required
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="active">Active (Visible in Store)</option>
              <option value="draft">Draft (Hidden)</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Colors (comma separated)
            </label>
            <input
              type="text"
              value={form.colorsText}
              onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
              placeholder="Black, Silver, Indigo"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Sizes / Editions (comma separated)
            </label>
            <input
              type="text"
              value={form.sizesText}
              onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
              placeholder="S, M, L, XL"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
            Description *
          </label>
          <textarea
            required
            minLength={15}
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        {/* Images Section */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-slate-700">Product Images</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Or paste /products/headphones.svg or https://..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
            >
              Add URL
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {form.images.map((img, idx) => (
              <div key={idx} className="relative h-16 w-20 rounded-lg border border-slate-200 bg-white p-1">
                <img
                  src={resolveImageUrl(img)}
                  alt="Preview"
                  className="h-full w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 p-0.5 text-white shadow"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Specs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-600">Specifications</span>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  specs: [...prev.specs, { key: '', value: '' }],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add Spec Row
            </button>
          </div>
          {form.specs.map((spec, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                placeholder="Key (e.g. Weight)"
                value={spec.key}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = { ...next[idx], key: e.target.value };
                  setForm({ ...form, specs: next });
                }}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Value (e.g. 250g)"
                value={spec.value}
                onChange={(e) => {
                  const next = [...form.specs];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setForm({ ...form, specs: next });
                }}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    specs: form.specs.filter((_, i) => i !== idx),
                  })
                }
                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {isAdmin && (
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Feature this product on Storefront Home
          </label>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : product ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
