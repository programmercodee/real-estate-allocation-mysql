import React, { useState, useEffect } from 'react';
import { Building, Users, Timer, RefreshCw, AlertCircle, Loader2, Award } from 'lucide-react';
import { apiService } from '../services/api';

const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('🔄 Fetching dashboard data...');
      const data = await apiService.getDashboard();
      console.log('✅ Dashboard data received:', data);

      setDashboardData(data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('❌ Dashboard fetch error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();

    // Auto-refresh every 15 seconds (slower to reduce load)
    const interval = setInterval(fetchDashboard, 15000);
    return () => clearInterval(interval);
  }, []);

  // Loading State
  if (loading && !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error && !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Dashboard Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchDashboard}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // No Data State
  if (!dashboardData || !dashboardData.towers || !Array.isArray(dashboardData.towers)) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600">Real-time allocation monitoring</p>
          </div>

          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">No Data Available</h2>
            <p className="text-gray-600 mb-4">No tower data found. Please check the backend.</p>
            <button
              onClick={fetchDashboard}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-600">Real-time allocation monitoring</p>
            </div>
            <div className="flex items-center space-x-2">
              {loading && (
                <Loader2 className="animate-spin h-5 w-5 text-blue-600" />
              )}
              <button
                onClick={fetchDashboard}
                disabled={loading}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {lastUpdated && (
            <p className="text-xs text-gray-500 mt-2">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          )}

          {error && (
            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
              ⚠️ {error}
            </div>
          )}
        </div>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Towers</h3>
            <p className="text-2xl font-bold text-blue-600">{dashboardData.towers.length}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Units</h3>
            <p className="text-2xl font-bold text-green-600">
              {dashboardData.towers.reduce((total, tower) => total + (tower.units?.length || 0), 0)}
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Active Timers</h3>
            <p className="text-2xl font-bold text-orange-600">
              {dashboardData.towers.reduce((total, tower) =>
                total + (tower.units?.filter(unit => unit.active_timer).length || 0), 0
              )}
            </p>
          </div>
        </div>

        {/* Towers Grid */}
        <div className="space-y-8">
          {dashboardData.towers.map(tower => (
            <div key={tower.tower_id} className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Tower Header */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
                <div className="flex items-center space-x-3">
                  <Building className="h-6 w-6 text-white" />
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Tower {tower.tower_number} - {tower.tower_name}
                    </h2>
                    <p className="text-blue-100 text-sm">
                      {tower.preference} • {tower.rera_approved ? 'RERA Approved' : 'Not RERA Approved'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Units Grid */}
              <div className="p-6">
                {!tower.units || !Array.isArray(tower.units) || tower.units.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No units available for this tower</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {tower.units.map(unit => (
                      <UnitCard key={unit.unit_id} unit={unit} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Separate UnitCard Component for better error isolation
const UnitCard = ({ unit }) => {
  if (!unit) {
    return (
      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
        <p className="text-gray-500 text-sm">Invalid unit data</p>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    const badges = {
      'available': 'bg-green-100 text-green-800',
      'pre_allocated': 'bg-yellow-100 text-yellow-800',
      'allocated': 'bg-blue-100 text-blue-800',
      'blocked': 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const formatTime = (seconds) => {
    if (!seconds || seconds <= 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Safely handle customers array
  const customers = unit.customers || [];
  const activeTimer = unit.active_timer;
  const winner = unit.winner;

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-medium text-gray-900">{unit.unit_code || `Unit ${unit.unit_id}`}</h3>
          <p className="text-sm text-gray-600">
            Floor {unit.floor_number || 'N/A'} • {unit.band || 'N/A'}
          </p>
          {unit.band_range && (
            <p className="text-xs text-purple-600">{unit.band_range}</p>
          )}
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(unit.status)}`}>
          {unit.status || 'unknown'}
        </span>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span>Size:</span>
          <span className="font-medium">{unit.size_sqft || 'N/A'} sqft</span>
        </div>
        <div className="flex justify-between">
          <span>Price:</span>
          <span className="font-medium text-green-600">
            ₹{unit.price ? unit.price.toLocaleString() : 'N/A'}
          </span>
        </div>
      </div>

      {/* Winner Information - NEW */}
      {winner && unit.status === 'allocated' && (
        <div className="mt-3 pt-3 border-t border-blue-100 bg-blue-50 -mx-4 -mb-4 px-4 pb-4 rounded-b-lg">
          <div className="flex items-center space-x-2 text-blue-700">
            <Award className="h-4 w-4" />
            <span className="text-sm font-medium">WINNER</span>
          </div>
          <div className="text-lg font-bold text-blue-800">
            {winner.ghng_number}
          </div>
          <div className="text-xs text-blue-600">
            {winner.name}
          </div>
          {winner.allocated_at && (
            <div className="text-xs text-blue-500">
              Allocated: {new Date(winner.allocated_at).toLocaleTimeString()}
            </div>
          )}
        </div>
      )}

      {/* Active Timer */}
      {activeTimer && !winner && (
        <div className="mt-3 pt-3 border-t border-orange-100 bg-orange-50 -mx-4 -mb-4 px-4 pb-4 rounded-b-lg">
          <div className="flex items-center space-x-2 text-orange-700">
            <Timer className="h-4 w-4" />
            <span className="text-sm font-medium">Group Timer Active</span>
          </div>
          <div className="text-lg font-bold text-orange-800">
            {formatTime(activeTimer.remaining_time)}
          </div>
          <div className="text-xs text-orange-600">
            {activeTimer.total_customers || 0} customers competing
          </div>
        </div>
      )}

      {/* Customer Competition */}
      {!activeTimer && !winner && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center space-x-2 mb-2">
            <Users className="h-4 w-4 text-gray-400" />
            <span className="text-sm font-medium">
              {customers.length} customer{customers.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="space-y-1">
            {customers.length === 0 ? (
              <p className="text-xs text-gray-500">No customers assigned</p>
            ) : (
              customers.map((customer, index) => (
                <div key={customer.ghng_number || index} className="flex justify-between items-center text-xs">
                  <span className="text-gray-600">
                    {customer.ghng_number || `Customer ${index + 1}`}
                  </span>
                  <div className="flex items-center space-x-1">
                    <span className={`px-2 py-1 rounded text-xs ${
                      customer.status === 'allocated' ? 'bg-green-100 text-green-800' :
                      customer.status === 'pre_allocated' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {customer.status || 'unknown'}
                    </span>
                    <span className="bg-gray-100 px-2 py-1 rounded text-xs">
                      #{customer.group_position || index + 1}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
