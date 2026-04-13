'use client';

import { useState } from 'react';
import axios from 'axios';

interface Parcel {
  surveyNumber: string;
  district: string;
  state: string;
  ipfsCid: string;
  currentOwner: string;
  isActive: boolean;
  isFrozen: boolean;
  registeredAt: string;
}

export default function VerifyPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [parcel, setParcel] = useState<Parcel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const searchParcel = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    setError('');
    setParcel(null);

    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/land/parcels/${searchQuery}`
      );
      setParcel(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Parcel not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🔍 Verify Land Ownership
        </h1>
        <p className="text-gray-600">
          Search by survey number to verify ownership on blockchain
        </p>
      </div>

      {/* Search */}
      <div className="max-w-xl mx-auto mb-8">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Enter survey number (e.g., MH-PUN-234-56A)"
            className="flex-1 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500"
            onKeyDown={(e) => e.key === 'Enter' && searchParcel()}
          />
          <button
            onClick={searchParcel}
            disabled={loading}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="max-w-xl mx-auto p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Results */}
      {parcel && (
        <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md overflow-hidden">
          <div className="bg-primary-600 px-6 py-4">
            <h2 className="text-white text-xl font-bold">
              {parcel.surveyNumber}
            </h2>
          </div>
          
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">State</p>
                <p className="font-medium">{parcel.state}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">District</p>
                <p className="font-medium">{parcel.district}</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <p className="text-sm text-gray-500">Current Owner</p>
              <p className="font-mono text-sm bg-gray-100 p-2 rounded">
                {parcel.currentOwner}
              </p>
            </div>

            <div className="border-t pt-4">
              <p className="text-sm text-gray-500">IPFS Document</p>
              <p className="font-mono text-sm bg-gray-100 p-2 rounded">
                {parcel.ipfsCid}
              </p>
            </div>

            <div className="flex gap-4">
              <span className={`px-3 py-1 rounded-full text-sm ${
                parcel.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {parcel.isActive ? '✅ Active' : '❌ Inactive'}
              </span>
              
              {parcel.isFrozen && (
                <span className="px-3 py-1 rounded-full text-sm bg-red-100 text-red-800">
                  ⚠️ Frozen
                </span>
              )}
            </div>

            <div className="text-sm text-gray-500">
              Registered: {new Date(parcel.registeredAt).toLocaleDateString()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}