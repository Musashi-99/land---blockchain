'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface Stats {
  totalParcels: number;
  pendingTransfers: number;
  fraudAlerts: number;
}

interface FraudAlert {
  id: string;
  surveyNumber: string;
  alertType: string;
  severity: string;
  description: string;
  createdAt: string;
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const fetchData = async () => {
      try {
        const [statsRes, alertsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/fraud-alerts`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        setStats(statsRes.data);
        setAlerts(alertsRes.data);
      } catch (err) {
        console.error('Failed to load admin data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-8">🔧 Admin Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <p className="text-3xl font-bold">{stats?.totalParcels || 0}</p>
          <p className="text-gray-600">Total Parcels</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <p className="text-3xl font-bold text-yellow-600">{stats?.pendingTransfers || 0}</p>
          <p className="text-gray-600">Pending Transfers</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <p className="text-3xl font-bold text-red-600">{stats?.fraudAlerts || 0}</p>
          <p className="text-gray-600">Fraud Alerts</p>
        </div>
      </div>

      {/* Fraud Alerts */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b">
          <h2 className="font-bold">🚨 Fraud Alerts</h2>
        </div>

        {alerts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No fraud alerts
          </div>
        ) : (
          <div className="divide-y">
            {alerts.map((alert) => (
              <div key={alert.id} className="px-6 py-4 flex justify-between items-center">
                <div>
                  <p className="font-medium">
                    {alert.surveyNumber || 'Unknown parcel'}
                  </p>
                  <p className="text-sm text-gray-500">{alert.description}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm ${
                  alert.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                  alert.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {alert.severity}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}