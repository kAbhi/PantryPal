import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 p-8 flex flex-col items-center gap-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">PantryPal</h1>
          <p className="mt-2 text-gray-500 text-sm leading-relaxed">
            Keep your kitchen stocked, effortlessly.
          </p>
        </div>

        <div className="w-full flex flex-col gap-3 mt-2">
          <Link
            href="/login"
            className="bg-blue-600 text-white rounded-lg py-3 w-full font-medium text-center block hover:bg-blue-700 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="border border-blue-600 text-blue-600 rounded-lg py-3 w-full font-medium text-center block hover:bg-blue-50 transition-colors"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
