# EasyMart REST API Endpoints Reference

Base URL: `http://localhost:5000/api` (or `https://<your-render-service>.onrender.com/api`)

Protected routes require header: `Authorization: Bearer <JWT_TOKEN>`

| Group | Method & Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register Customer or Seller |
| | `POST /api/auth/login` | Public | Login & get JWT |
| | `POST /api/auth/logout` | Public | Logout |
| | `GET /api/auth/me` | Private | Current authenticated profile |
| | `POST /api/auth/forgot-password` | Public | Generate password reset token |
| | `POST /api/auth/reset-password` | Public | Reset password with token |
| **Users** | `PUT /api/users/profile` | Private | Update profile/store details |
| | `PUT /api/users/change-password` | Private | Change password |
| | `GET/POST/PUT/DELETE /api/users/addresses` | Owner | CRUD Indian shipping addresses |
| **Categories** | `GET /api/categories` | Public | List active categories + counts |
| | `POST/PUT/DELETE /api/categories/:id` | Admin | Manage categories |
| **Products** | `GET /api/products` | Public | Search, filter, sort, paginate catalogue |
| | `GET /api/products/:idOrSlug` | Public | Single product detail |
| | `GET /api/products/seller/mine` | Seller / Admin | Seller's own product listings |
| | `POST/PUT/DELETE /api/products` | Owner / Admin | Create, update, delete product |
| | `POST /api/products/upload-image` | Seller / Admin | Upload image via Multer |
| | `GET/POST /api/products/:id/reviews` | Public / Private | View & submit product reviews |
| **Cart & Wishlist** | `GET/POST/DELETE /api/cart` | Private | Persistent shopping cart |
| | `POST /api/cart/merge` | Private | Merge guest cart on login |
| | `PUT/DELETE /api/cart/items/:itemId` | Private | Update qty / remove item |
| | `GET/POST/DELETE /api/wishlist` | Private | Persistent saved wishlist |
| **Orders** | `POST /api/orders/validate-coupon` | Private | Validate INR promo coupon |
| | `POST /api/orders` | Private | Create order with atomic stock check |
| | `POST /api/orders/:id/mock-pay` | Owner | Simulate sandbox UPI/Card/COD payment |
| | `GET /api/orders/my` | Private | Customer order history |
| | `GET /api/orders/seller/mine` | Seller / Admin | Orders containing seller's items |
| | `GET /api/orders/:id` | Involved | Order receipt & status timeline |
| | `PATCH /api/orders/:id/cancel` | Owner / Admin | Cancel eligible order & restore stock |
| | `PATCH /api/orders/:id/status` | Admin | Update fulfillment status |
| **Notifications** | `GET/PATCH/DELETE /api/notifications` | Private | Fetch & manage alerts |
| **Admin** | `GET /api/admin/analytics` | Admin | Storewide revenue, orders, low-stock |
| | `GET /api/admin/orders` | Admin | All orders list & search |
| | `GET/PATCH /api/admin/users` | Admin | Manage user status & roles |
| | `GET/POST/PATCH/DELETE /api/admin/coupons` | Admin | Manage promo coupons |
