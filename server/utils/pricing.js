const roundCurrency = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Calculates order subtotal, coupon discount, shipping fee, GST, and grand total in INR.
 * Free Pan-India express shipping on orders with subtotal >= ₹999; otherwise ₹79 flat shipping.
 * Estimated GST is 18% on post-discount subtotal (rounded to nearest Rupee).
 */
const calculateOrderTotals = (items = [], coupon = null) => {
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0)
  );

  let discount = 0;
  let couponCode = '';

  if (coupon && subtotal >= Number(coupon.minOrderAmount || 0)) {
    couponCode = coupon.code;
    if (coupon.discountType === 'percentage') {
      discount = Math.round((subtotal * Number(coupon.discountValue)) / 100);
      if (coupon.maxDiscountAmount && discount > Number(coupon.maxDiscountAmount)) {
        discount = roundCurrency(coupon.maxDiscountAmount);
      }
    } else {
      discount = roundCurrency(Number(coupon.discountValue));
    }
    if (discount > subtotal) {
      discount = subtotal;
    }
  }

  const discountedSubtotal = roundCurrency(Math.max(0, subtotal - discount));
  const shippingFee = discountedSubtotal === 0 || discountedSubtotal >= 999 ? 0 : 79;
  const tax = Math.round(discountedSubtotal * 0.18);
  const grandTotal = roundCurrency(discountedSubtotal + shippingFee + tax);

  return {
    subtotal,
    discount,
    couponCode,
    shippingFee,
    tax,
    grandTotal,
  };
};

module.exports = { roundCurrency, calculateOrderTotals };
