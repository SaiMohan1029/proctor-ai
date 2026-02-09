import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="rounded-2xl bg-white p-6 shadow-md text-center">
        <div className="text-2xl font-bold text-slate-900">404</div>
        <div className="mt-1 text-slate-500">Page not found</div>
        <Link
          className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          to="/login"
        >
          Go Login
        </Link>
      </div>
    </div>
  );
}
