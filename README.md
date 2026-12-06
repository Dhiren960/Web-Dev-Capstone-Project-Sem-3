# EasyMart: Full-Stack MERN E-Commerce Platform

EasyMart is an e-commerce web app for Indian shoppers, sellers and admins, with ₹ pricing, 18% GST, mock payment and order tracking.

**Live:** https://easymart-pearl.vercel.app
**API:** https://web-dev-capstone-project-sem-3.onrender.com/api/health

## Features
- Register, login (JWT, bcrypt) and 3 roles: Customer, Seller, Admin
- Product search, filters, cart, wishlist, checkout with promo codes and mock payment
- Order tracking, admin dashboard, seller product management

## Tech Stack
React, Vite, Tailwind CSS | Node.js, Express.js | MongoDB Atlas, Mongoose | Vercel, Render

## Setup
1. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`, then fill them in.
2. `cd server && npm install && npm run seed && npm run dev`
3. `cd client && npm install && npm run dev`

## Environment Variables
- server: `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `MAX_FILE_SIZE_MB`
- client: `VITE_API_URL`, `VITE_ASSET_URL`

## Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | admin@easymart.in | Admin@123 |
| Seller | seller@easymart.in | Seller@123 |
| Customer | customer@easymart.in | Customer@123 |

Promo codes: `WELCOME10`, `FLAT500`, `FESTIVE20`

## Docs
[API endpoints](docs/API_ENDPOINTS.md) | [Database schema](docs/DATABASE_SCHEMA.md) | [Deployment guide](docs/DEPLOYMENT_GUIDE.md)

## Attribution
Built with open-source libraries (React, Express, Mongoose and others). An AI coding assistant was used for guidance and code generation.
