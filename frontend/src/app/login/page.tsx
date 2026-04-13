'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'options' | 'aadhaar'>('options');
  const [aadhaar, setAadhaar] = useState('');
  const [otp, setOtp] = useState('');
  const [txnId, setTxnId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const requestOTP = async () => {
    if (!aadhaar || aadhaar.length !== 12) {
      setError('Enter valid 12-digit Aadhaar');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/aadhaar/otp`,
        { aadhaar }
      );
      setTxnId(res.data.txnId);
      setStep('aadhaar');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/aadhaar/verify`,
        { txnId, otp }
      );
      
      localStorage.setItem('accessToken', res.data.accessToken);
      localStorage.setItem('refreshToken', res.data.refreshToken);
      
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-2xl font-bold text-center mb-6">
          🔐 Login to Land Registry
        </h1>

        {step === 'options' && (
          <div className="space-y-4">
            <button
              onClick={requestOTP}
              disabled={loading}
              className="w-full py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              {loading ? 'Loading...' : 'Login with Aadhaar OTP'}
            </button>

            <div className="text-center text-gray-500">or</div>

            <button
              onClick={() => router.push('/dashboard')}
              className="w-full py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Connect Wallet (Coming Soon)
            </button>
          </div>
        )}

        {step === 'aadhaar' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Enter OTP sent to your Aadhaar-linked mobile
            </p>

            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full px-4 py-3 border rounded-lg text-center text-2xl tracking-widest"
              maxLength={6}
            />

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button
              onClick={verifyOTP}
              disabled={loading || otp.length !== 6}
              className="w-full py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}