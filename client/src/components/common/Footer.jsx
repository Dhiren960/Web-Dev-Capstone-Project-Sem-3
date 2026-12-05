import { Link } from 'react-router-dom';
import { ShoppingBag, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="no-print mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold text-white">
                Easy<span className="text-indigo-400">Mart</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
              Full-stack MERN E-Commerce Platform built for Indian shoppers, verified local sellers,
              and store administrators—with INR (₹) pricing, GST billing, and live order tracking.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 border border-emerald-500/20">
              <ShieldCheck className="h-4 w-4" />
              UPI, RuPay & Card Sandbox Payment Mode Active — Test Environment Only
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Popular Categories
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/products" className="hover:text-white transition">
                  All Products (60+)
                </Link>
              </li>
              <li>
                <Link to="/category/electronics-audio" className="hover:text-white transition">
                  Electronics & Audio
                </Link>
              </li>
              <li>
                <Link to="/category/mobiles-wearables" className="hover:text-white transition">
                  Mobiles & Wearables
                </Link>
              </li>
              <li>
                <Link to="/category/home-kitchen" className="hover:text-white transition">
                  Home & Kitchen
                </Link>
              </li>
              <li>
                <Link to="/category/fashion-apparel" className="hover:text-white transition">
                  Fashion & Apparel
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Account & Portals
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/orders" className="hover:text-white transition">
                  My Orders & Tracking
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition">
                  Profile & Indian Addresses
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition">
                  Demo Accounts Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} EasyMart India. MERN Capstone Project.</p>
          <p>MongoDB • Express.js • React.js • Node.js</p>
        </div>
      </div>
    </footer>
  );
}
