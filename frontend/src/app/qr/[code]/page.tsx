'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';

export default function QRCodePage() {
  const params = useParams();
  const code = params.code as string;
  const [parcel, setParcel] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) return;

    const fetchData = async () => {
      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/land/parcels/${code}`
        );
        setParcel(res.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Parcel not found');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [code]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-xl font-bold text-red-600">Invalid QR Code</h1>
          <p className="text-gray-500 mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-primary-600 px-6 py-4 text-center">
          <h1 className="text-white text-xl font-bold">
            🏡 Land Registry
          </h1>
        </div>

        {/* Parcel Info */}
        {parcel && (
          <div className="p-6 space-y-4">
            <div className="text-center">
              <p className="text-sm text-gray-500">Survey Number</p>
              <p className="text-2xl font-bold">{parcel.surveyNumber}</p>
            </div>

            <div className="border-t pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">State</p>
                  <p className="font-medium">{parcel.state}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">District</p>
                  <p className="font-medium">{parcel.district}</p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <p className="text-xs text-gray-500">Owner</p>
              <p className="font-mono text-xs bg-gray-100 p-2 rounded">
                {parcel.currentOwner?.walletAddress || 'Not specified'}
              </p>
            </div>

            {/* Status */}
            <div className="flex justify-center gap-2">
              <span className={`px-4 py-2 rounded-full text-sm font-bold ${
                parcel.isActive && !parcel.isFrozen
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {parcel.isFrozen ? '⚠️ FROZEN' : parcel.isActive ? '✅ VERIFIED' : '❌ INACTIVE'}
              </span>
            </div>

            <p className="text-xs text-center text-gray-400">
              Verified on {new Date().toLocaleDateString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}