import React, { useState } from 'react';
import CustomerLogin from './components/CustomerLogin';
import CustomerDashboard from './components/CustomerDashboard';
import AdminDashboard from './components/AdminDashboard';
import { apiService } from './services/api';

function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('customer'); // 'customer' or 'admin'

  const handleLogin = async (ghngNumber) => {
    try {
      const loginData = await apiService.login(ghngNumber);
      setUser(loginData);
    } catch (error) {
      throw error;
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (view === 'admin') {
    return (
      <div>
        <div className="fixed top-4 right-4 z-50">
          <button
            onClick={() => setView('customer')}
            className="px-4 py-2 bg-white text-gray-700 rounded-lg shadow-md hover:shadow-lg transition-shadow"
          >
            Customer View
          </button>
        </div>
        <AdminDashboard />
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <div className="fixed top-4 right-4 z-50">
          <button
            onClick={() => setView('admin')}
            className="px-4 py-2 bg-gray-800 text-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
          >
            Admin Dashboard
          </button>
        </div>
        <CustomerLogin onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div>
      <div className="fixed top-4 right-4 z-50">
        <button
          onClick={() => setView('admin')}
          className="px-4 py-2 bg-gray-800 text-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
        >
          Admin Dashboard
        </button>
      </div>
      <CustomerDashboard
        customer={user.customer}
        unit={user.unit}
        competition={user.competition}
        websocketUrl={user.websocket_url}
        timerInfo={user.timer_info}
        onLogout={handleLogout}
      />
    </div>
  );
}

export default App;
