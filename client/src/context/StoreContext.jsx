import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { cartService } from '../services/cartService';
import { adminService } from '../services/adminService';
import { GUEST_CART_KEY, getErrorMessage } from '../services/api';

const StoreContext = createContext(null);

const readGuestCart = () => {
  try {
    const raw = sessionStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items) => {
  try {
    sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage issues
  }
};

const buildGuestCartSummary = (items) => {
  const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
  const itemCount = items.reduce((s, i) => s + Number(i.quantity), 0);
  return {
    items,
    subtotal: Math.round((subtotal + Number.EPSILON) * 100) / 100,
    itemCount,
  };
};

export function StoreProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [cart, setCart] = useState({ items: [], subtotal: 0, itemCount: 0 });
  const [wishlist, setWishlist] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [syncingCart, setSyncingCart] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await adminService.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Quietly handle notification polling errors
    }
  }, [isAuthenticated]);

  const syncUserStore = useCallback(async () => {
    if (!isAuthenticated) {
      const guestItems = readGuestCart();
      setCart(buildGuestCartSummary(guestItems));
      setWishlist([]);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setSyncingCart(true);
    try {
      const guestItems = readGuestCart();
      let cartResp;
      if (guestItems.length > 0) {
        cartResp = await cartService.mergeGuestCart(guestItems);
        sessionStorage.removeItem(GUEST_CART_KEY);
      } else {
        cartResp = await cartService.getCart();
      }
      setCart(cartResp.cart || { items: [], subtotal: 0, itemCount: 0 });

      const [wishResp, notifResp] = await Promise.all([
        cartService.getWishlist(),
        adminService.getNotifications(),
      ]);
      setWishlist(wishResp.products || []);
      setNotifications(notifResp.notifications || []);
      setUnreadCount(notifResp.unreadCount || 0);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to sync cart and wishlist.'), 'error');
    } finally {
      setSyncingCart(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    syncUserStore();
  }, [syncUserStore, user?._id]);

  const addToCart = async (product, quantity = 1, selectedColor = '', selectedSize = '') => {
    if (product.stock < 1) {
      showToast('This item is currently out of stock.', 'warning');
      return false;
    }

    const colorVal = selectedColor || product.colors?.[0] || '';
    const sizeVal = selectedSize || product.sizes?.[0] || '';

    if (!isAuthenticated) {
      const guestItems = readGuestCart();
      const idx = guestItems.findIndex(
        (i) =>
          i.productId === product._id &&
          i.selectedColor === colorVal &&
          i.selectedSize === sizeVal
      );
      if (idx > -1) {
        const nextQty = guestItems[idx].quantity + quantity;
        if (nextQty > product.stock) {
          showToast(`Only ${product.stock} unit(s) available in stock.`, 'warning');
          return false;
        }
        guestItems[idx].quantity = nextQty;
        guestItems[idx].lineTotal = Math.round(nextQty * product.price * 100) / 100;
      } else {
        guestItems.push({
          _id: `guest-${product._id}-${colorVal}-${sizeVal}`,
          productId: product._id,
          name: product.name,
          slug: product.slug,
          brand: product.brand,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: product.images?.[0] || '/products/placeholder.svg',
          stock: product.stock,
          quantity: Math.min(quantity, product.stock),
          selectedColor: colorVal,
          selectedSize: sizeVal,
          lineTotal: Math.round(Math.min(quantity, product.stock) * product.price * 100) / 100,
        });
      }
      writeGuestCart(guestItems);
      setCart(buildGuestCartSummary(guestItems));
      showToast(`Added "${product.name}" to cart.`, 'success');
      return true;
    }

    try {
      const data = await cartService.addToCart({
        productId: product._id,
        quantity,
        selectedColor: colorVal,
        selectedSize: sizeVal,
      });
      setCart(data.cart);
      showToast(`Added "${product.name}" to cart.`, 'success');
      return true;
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      return false;
    }
  };

  const updateCartQty = async (itemId, quantity) => {
    if (!isAuthenticated) {
      const guestItems = readGuestCart();
      const updated = guestItems
        .map((item) => {
          if (item._id !== itemId) return item;
          if (quantity <= 0) return null;
          const bounded = Math.min(quantity, item.stock);
          return {
            ...item,
            quantity: bounded,
            lineTotal: Math.round(bounded * item.price * 100) / 100,
          };
        })
        .filter(Boolean);
      writeGuestCart(updated);
      setCart(buildGuestCartSummary(updated));
      return;
    }

    try {
      const data = await cartService.updateItem(itemId, quantity);
      setCart(data.cart);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const removeFromCart = async (itemId) => {
    if (!isAuthenticated) {
      const updated = readGuestCart().filter((i) => i._id !== itemId);
      writeGuestCart(updated);
      setCart(buildGuestCartSummary(updated));
      showToast('Removed item from cart.', 'info');
      return;
    }

    try {
      const data = await cartService.removeItem(itemId);
      setCart(data.cart);
      showToast('Removed item from cart.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const clearCart = async () => {
    if (!isAuthenticated) {
      sessionStorage.removeItem(GUEST_CART_KEY);
      setCart({ items: [], subtotal: 0, itemCount: 0 });
      return;
    }
    try {
      const data = await cartService.clearCart();
      setCart(data.cart);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const refreshCart = async () => {
    if (!isAuthenticated) return;
    try {
      const data = await cartService.getCart();
      setCart(data.cart);
    } catch {
      // Ignore
    }
  };

  const isWishlisted = (productId) => wishlist.some((p) => p._id === productId);

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to save items to your wishlist.', 'info');
      return false;
    }
    try {
      const data = await cartService.toggleWishlist(productId);
      setWishlist(data.products || []);
      showToast(data.message, data.added ? 'success' : 'info');
      return data.added;
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      return false;
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await adminService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await adminService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        notifications,
        unreadCount,
        syncingCart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        refreshCart,
        isWishlisted,
        toggleWishlist,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};
