# EasyMart — Full-Stack MERN E-Commerce Platform (India)

**EasyMart** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) **E-Commerce Capstone Platform** tailored for Indian shoppers, verified local sellers, and store administrators—featuring Indian Rupee (`₹`) pricing, 60 curated products across 8 categories, 18% GST billing, Indian delivery addresses, and live order tracking.

---

## Core Features

### 1. Authentication, Roles & Security
- **JWT Authentication & bcrypt Hashing**: Passwords hashed with `bcryptjs`; stateless JWT Bearer authentication enforced by Express middleware (`protect`, `authorize`).
- **3 Meaningful Roles**:
  - **Customer**: Browse 60+ products, manage persistent cart & wishlist, save Indian delivery addresses, apply INR promo codes, complete mock UPI/Card/COD checkout, track/cancel orders, write verified-purchase reviews.
  - **Seller**: Manage own store's products, upload product images, monitor low-stock alerts, and inspect customer orders containing their items.
  - **Admin**: Storewide analytics (revenue, orders, low-stock alerts), category CRUD, full product & inventory management, order fulfillment (`Placed` → `Confirmed` → `Shipped` → `Delivered` / `Cancelled`), user moderation, and promo coupon management.
- **Forgot / Reset Password**: Token-based password recovery workflow (`NODE_ENV=development` returns a demo token preview for local evaluation).

### 2. Storefront, Discovery & Product Details
- Modern storefront with top promo bar, quick category strip, live hero showcase, featured bestsellers, trending items, and trust strip.
- Full Catalogue with debounced keyword search, category filter, INR price presets & min/max inputs, minimum rating filter, in-stock toggle, sorting, and pagination.
- Product Detail page with multi-image gallery, SKU & specs table, color/size variants, **Add to Cart + Buy Now**, Indian dispatch summary, and verified customer review histogram.

### 3. Persistent Cart, Wishlist & Atomic Checkout (INR ₹)
- **MongoDB Cart & Wishlist**: Persisted per user in MongoDB; guest cart merges automatically on login.
- **INR Pricing & Promo Engine**:
  - **Free Pan-India Express Delivery** on orders `₹999+` (`₹79` flat below `₹999`)
  - **18% GST** calculation
  - Promo codes: `WELCOME10` (10% off `₹999+`), `FLAT500` (`₹500` off `₹2,999+`), `FESTIVE20` (20% off `₹1,999+`)
- **Atomic Stock Deduction**: `Product.findOneAndUpdate` prevents overselling during concurrent checkouts and rolls back cleanly on stock conflict.

### 4. Sandbox Payment & Order Tracking
- **Demo Payment Simulator**: Supports `Simulated UPI (GPay / PhonePe / Paytm)`, `Simulated Card (RuPay / Visa / Mastercard)`, and `Cash on Delivery`. Never collects real banking or card numbers.
- **Order Tracking**: 4-step fulfillment tracker, timestamped status timeline, printable receipt, eligible customer cancellation with stock restore, and live notifications.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS, Lucide React, Axios |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS, Express Rate Limit |
| **Database** | MongoDB + Mongoose ODM (10 relational schemas) |
| **Deployment** | Vercel (`client/vercel.json`) + Render (`render.yaml`) + MongoDB Atlas |

---

## Local Setup & Run Guide

### 1. Install Dependencies
```powershell
cd server
npm install

cd ..\client
npm install
```

### 2. Seed Database (60 Products, 8 Categories, Indian Demo Accounts)
```powershell
cd ..\server
npm run seed
```

### 3. Start Backend & Frontend (2 Separate Terminals)
- Terminal 1 (Backend API on `http://localhost:5000`):
  ```powershell
  cd server
  npm run dev
  ```
- Terminal 2 (Frontend Vite app on `http://localhost:5173`):
  ```powershell
  cd client
  npm run dev
  ```

---

## Demo Credentials & Promo Codes

| Role | Name | Email | Password | Portal |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Aarav Sharma | `admin@easymart.in` | `Admin@123` | `/admin` |
| **Seller** | Rohan Deshmukh | `seller@easymart.in` | `Seller@123` | `/seller` |
| **Customer** | Priya Nair | `customer@easymart.in` | `Customer@123` | `/` & `/orders` |

- **Promo Codes**: `WELCOME10`, `FLAT500`, `FESTIVE20`
- **Deployment Instructions**: See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for step-by-step **Vercel + Render + MongoDB Atlas** instructions.
