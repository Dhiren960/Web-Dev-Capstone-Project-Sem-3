# EasyMart Database Schema & Entity-Relationship Overview

EasyMart uses **MongoDB** with **Mongoose ODM** across **10 collections** (`easymart_ecommerce`).

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Address : "saves"
    User ||--o{ Product : "sells"
    User ||--|| Cart : "owns"
    User ||--|| Wishlist : "owns"
    User ||--o{ Order : "places"
    User ||--o{ Review : "writes"
    User ||--o{ Notification : "receives"
    Category ||--o{ Product : "categorizes"
    Product ||--o{ Review : "has"
```

## Collections Summary

1. **`User`** (`server/models/User.js`): `name`, `email` (unique), `passwordHash` (`bcryptjs`), `role` (`'customer' | 'seller' | 'admin'`), `isActive`, `phone`, `storeName`, `storeDescription`, `resetPasswordToken`, `resetPasswordExpires`.
2. **`Address`** (`server/models/Address.js`): `userId` (ref `User`), `label`, `fullName`, `phone`, `street`, `apartment`, `city`, `state`, `postalCode` (PIN Code), `country` (default `'India'`), `isDefault`.
3. **`Category`** (`server/models/Category.js`): `name` (unique), `slug` (unique), `description`, `imageUrl`, `icon`, `isActive`.
4. **`Product`** (`server/models/Product.js`): `name`, `slug`, `sku` (`EM-...`), `brand`, `description`, `price` (INR ₹), `compareAtPrice` (MRP ₹), `images[]`, `categoryId`, `sellerId`, `stock`, `lowStockThreshold`, `colors[]`, `sizes[]`, `specs[]`, `tags[]`, `status`, `isFeatured`, `averageRating`, `ratingCount`, `soldCount`.
5. **`Cart`** (`server/models/Cart.js`): `userId` (unique), `items[{ productId, quantity, selectedColor, selectedSize }]`.
6. **`Wishlist`** (`server/models/Wishlist.js`): `userId` (unique), `productIds[]`.
7. **`Coupon`** (`server/models/Coupon.js`): `code` (unique uppercase), `description`, `discountType`, `discountValue`, `minOrderAmount`, `maxDiscountAmount`, `expiresAt`, `usageLimit`, `usedCount`, `isActive`.
8. **`Order`** (`server/models/Order.js`): `orderNumber` (`EM-YYYYMMDD-XXXX`), `userId`, `addressSnapshot`, `itemsSnapshot[]`, `totals` (`subtotal`, `discount`, `couponCode`, `shippingFee`, `tax` 18% GST, `grandTotal`), `paymentMethod`, `paymentStatus`, `paymentReference`, `orderStatus`, `trackingNumber`, `statusHistory[]`.
9. **`Review`** (`server/models/Review.js`): `userId`, `productId` (unique compound index), `rating` (1–5), `title`, `comment`, `isVerifiedPurchase`.
10. **`Notification`** (`server/models/Notification.js`): `recipientId`, `type`, `title`, `message`, `link`, `isRead`.
