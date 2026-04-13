'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

interface LandParcel {
  id: string;
  surveyNumber: string;
  district: string;
  state: string;
  isActive: boolean;
  isFrozen: boolean;
  registeredAt: string;
}

interface User {
  id: string;
  role: string;
  walletAddress: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [lands, setLands] = useState<LandParcel[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const [userRes, landsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/land/search`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        setUser(userRes.data);
        setLands(landsRes.data.parcels || []);
      } catch (err) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
          <p className="text-gray-600">
            {user?.role === 'OFFICER' || user?.role === 'ADMIN' 
              ? `Logged in as ${user.role}` 
              : 'Land Owner'}
          </p>
        </div>
        <button
          onClick={logout}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Logout
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <p className="text-3xl font-bold text-primary-600">{lands.length}</p>
          <p className="text-gray-600">Total Lands</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <p className="text-3xl font-bold text-green-600">
            {lands.filter(l => l.isActive).length}
          </p>
          <p className="text-gray-600">Active</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <p className="text-3xl font-bold text-red-600">
            {lands.filter(l => l.isFrozen).length}
          </p>
          <p className="text-gray-600">Frozen</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <button
          onClick={() => router.push('/dashboard/transfer')}
          className="p-6 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-left"
        >
          <h3 className="text-lg font-bold">🔄 Transfer Land</h3>
          <p className="text-sm opacity-80">Transfer ownership to another person</p>
        </button>
        
        <button
          onClick={() => router.push('/dashboard/documents')}
          className="p-6 bg-white border-2 border-gray-200 rounded-lg hover:border-primary-500 text-left"
        >
          <h3 className="text-lg font-bold text-gray-900">📄 My Documents</h3>
          <p className="text-sm text-gray-600">View and upload land documents</p>
        </button>
      </div>

      {/* Land List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-lg font-bold">My Land Parcels</h2>
        </div>

        {lands.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No land parcels found. Contact an officer to register land.
          </div>
        ) : (
          <div className="divide-y">
            {lands.map((land) => (
              <div key={land.id} className="px-6 py-4 flex justify-between items-center">
                <div>
                  <h3 className="font-medium text-gray-900">{land.surveyNumber}</h3>
                  <p className="text-sm text-gray-500">
                    {land.district}, {land.state}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {land.isFrozen && (
                    <span className="px-2 py-1 bg-red-100 text-red-800 text-sm rounded">
                      ⚠️ Frozen
                    </span>
                  )}
                  <span className={`px-2 py-1 text-sm rounded ${
                    land.isActive 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {land.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin Link */}
      {(user?.role === 'OFFICER' || user?.role === 'ADMIN') && (
        <div className="mt-8">
          <button
            onClick={() => router.push('/admin')}
            className="text-primary-600 hover:underline"
          >
            → Go to Admin Dashboard
          </button>
        </div>
      )}
    </div>
  );
}