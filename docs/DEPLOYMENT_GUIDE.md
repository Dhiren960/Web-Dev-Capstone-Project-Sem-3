# EasyMart Deployment Guide (MongoDB Atlas + Render + Vercel)

This guide shows how to deploy **EasyMart** live for free using **MongoDB Atlas** (database), **Render** (Express backend), and **Vercel** (React frontend), plus an alternative single-service option.

---

## Step 1: Host MongoDB on MongoDB Atlas (Free Tier)
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0 Shared Cluster** (pick **Mumbai `ap-south-1`** region for lowest latency in India).
2. Under **Database Access**, create a database user (e.g., `easymart_user` + strong password).
3. Under **Network Access**, click **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)** so Render can connect.
4. Click **Connect → Drivers** and copy your connection string:
   ```text
   mongodb+srv://easymart_user:<PASSWORD>@cluster0.xxxxx.mongodb.net/easymart_ecommerce?retryWrites=true&w=majority
   ```
5. *(Seed Atlas once from your computer)* Temporarily set `MONGODB_URI` in `server/.env` to the Atlas URI (or run in PowerShell):
   ```powershell
   cd server
   $env:MONGODB_URI="mongodb+srv://..."
   npm run seed
   ```
   This populates all 60 products, 8 categories, coupons, and demo accounts into Atlas.

---

## Step 2: Push Code to GitHub
1. Make sure `.env` and `node_modules` are **NOT** committed (already covered by `.gitignore`).
2. Push the `easymart-ecommerce` folder to a GitHub repository.

---

## Step 3: Deploy Backend (`server/`) on Render
1. Sign in to [Render](https://render.com) with GitHub → **New +** → **Web Service**.
2. Connect your GitHub repository and configure:
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
3. Add **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = *(your MongoDB Atlas connection string from Step 1)*
   - `JWT_SECRET` = *(a long random secret string, e.g. 64 characters)*
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = `https://your-app.vercel.app` *(update once Vercel gives your URL)*
   - `MAX_FILE_SIZE_MB` = `5`
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{ "success": true }`.

> **Note on Render Free Tier:** Free instances spin down after 15 minutes of inactivity and take ~30–50 seconds to wake up on the first request. Keep a browser tab open right before your viva/demo! Also note Render's local disk is ephemeral across restarts, so newly uploaded files via Multer reset on redeploy (the 60 seeded products' SVGs live in `client/public/products/` on Vercel and always persist!).

---

## Step 4: Deploy Frontend (`client/`) on Vercel
1. Sign in to [Vercel](https://vercel.com) with GitHub → **Add New → Project** → import your repo.
2. Configure:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variables** in Vercel:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
   - `VITE_ASSET_URL` = `https://<your-render-service>.onrender.com`
4. Click **Deploy**. (`client/vercel.json` is already included so refreshing `/products`, `/orders`, or `/admin` never gives a 404.)
5. Copy your live Vercel URL (e.g. `https://easymart-india.vercel.app`), go back to Render → Environment Variables, update `CLIENT_URL` to your exact Vercel URL, and save (Render auto-restarts).

---

## Alternative Deployment Option (Railway / Koyeb)
If you prefer faster cold starts or deploying both services in one dashboard:
- **Railway** (`railway.app`): Create two services from the same GitHub repo (`server/` + `client/`), or run a single Express service serving the built `client/dist/` folder.
- **Netlify (Frontend) + Render (Backend)**: Same environment variables (`VITE_API_URL`, `VITE_ASSET_URL`) with a `_redirects` rule `/* /index.html 200` if deploying `client/` on Netlify.
