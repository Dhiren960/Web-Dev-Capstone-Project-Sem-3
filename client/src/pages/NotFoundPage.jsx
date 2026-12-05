import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Compass className="h-8 w-8" />
      </div>
      <p className="text-sm font-extrabold uppercase tracking-wider text-brand-600">404 Error</p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you are looking for doesn&apos;t exist or may have been moved.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
        >
          Back to Home
        </Link>
        <Link
          to="/products"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          Browse Catalogue
        </Link>
      </div>
    </div>
  );
}
