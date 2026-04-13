import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          🏡 Digital Land Registry
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Blockchain-powered land ownership verification for India. 
          Immutable, transparent, and fraud-resistant.
        </p>
      </div>

      {/* Features */}
      <div className="grid grid-cols-3 gap-8 mb-12">
        <div className="text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h3 className="font-bold mb-2">Blockchain Verified</h3>
          <p className="text-gray-600 text-sm">
            tamper-proof records on Polygon network
          </p>
        </div>
        <div className="text-center">
          <div className="text-4xl mb-4">⚡</div>
          <h3 className="font-bold mb-2">Instant Verification</h3>
          <p className="text-gray-600 text-sm">
            Verify ownership in seconds, not months
          </p>
        </div>
        <div className="text-center">
          <div className="text-4xl mb-4">🏛️</div>
          <h3 className="font-bold mb-2">Government Integration</h3>
          <p className="text-gray-600 text-sm">
            Built for regulatory compliance
          </p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="flex justify-center gap-4">
        <Link
          href="/verify"
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          🔍 Verify Land
        </Link>
        <Link
          href="/login"
          className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Login
        </Link>
      </div>

      {/* Stats - placeholder */}
      <div className="mt-16 text-center text-gray-400 text-sm">
        <p>10,000+ parcels registered • 500+ transfers completed • 99.9% uptime</p>
      </div>
    </div>
  );
}