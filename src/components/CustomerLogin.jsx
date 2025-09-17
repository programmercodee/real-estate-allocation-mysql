import React, { useState } from 'react';
import { User, Building, AlertCircle } from 'lucide-react';

const CustomerLogin = ({ onLogin }) => {
  const [ghngNumber, setGhngNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await onLogin(ghngNumber);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (ghng) => {
    setGhngNumber(ghng);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Building className="mx-auto h-16 w-16 text-blue-600" />
          <h1 className="mt-6 text-3xl font-extrabold text-gray-900">
            Naigaon Real Estate
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Allocation Day 1 - Pre-allocated Customer Login
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="ghng" className="block text-sm font-medium text-gray-700">
              GHNG Number
            </label>
            <div className="mt-1 relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="ghng"
                name="ghng"
                type="text"
                required
                value={ghngNumber}
                onChange={(e) => setGhngNumber(e.target.value)}
                className="pl-10 appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="Enter your GHNG number (e.g., GHNG0001)"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center space-x-2 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !ghngNumber}
            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Logging in...' : 'Access Pre-allocated Unit'}
          </button>
        </form>

        <div className="mt-8">
          <h3 className="text-sm font-medium text-gray-900 mb-4">Quick Test Login:</h3>
          <div className="grid grid-cols-3 gap-2">
            {['GHNG0001', 'GHNG0002', 'GHNG0003', 'GHNG0004', 'GHNG0005', 'GHNG0006'].map(ghng => (
              <button
                key={ghng}
                onClick={() => quickLogin(ghng)}
                className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-md text-gray-700 transition-colors"
              >
                {ghng}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-gray-500 text-center">
          <p>Demo: Use GHNG0001 to GHNG0075 for testing</p>
          <p>Each unit has 3 competing customers</p>
        </div>
      </div>
    </div>
  );
};

export default CustomerLogin;
