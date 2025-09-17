import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // Increased timeout
  headers: {
    'Content-Type': 'application/json',
  }
});

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    if (error.response) {
      // Server responded with error status
      throw new Error(error.response.data?.detail || `Server Error: ${error.response.status}`);
    } else if (error.request) {
      // Network error
      throw new Error('Network Error: Cannot connect to server');
    } else {
      // Other error
      throw new Error(`Request Error: ${error.message}`);
    }
  }
);

export const apiService = {
  // Customer Login
  login: async (ghngNumber) => {
    try {
      const response = await api.post('/api/login', {
        ghng_number: ghngNumber
      });
      return response.data;
    } catch (error) {
      throw error; // Re-throw to let interceptor handle it
    }
  },

  // Get Dashboard Data with Validation
  getDashboard: async () => {
    try {
      const response = await api.get('/api/dashboard');
      const data = response.data;
      
      // Validate response structure
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid dashboard data format');
      }
      
      if (!Array.isArray(data.towers)) {
        console.warn('Dashboard towers is not an array:', data.towers);
        data.towers = [];
      }
      
      // Validate each tower structure
      data.towers = data.towers.map(tower => ({
        ...tower,
        units: Array.isArray(tower.units) ? tower.units.map(unit => ({
          ...unit,
          customers: Array.isArray(unit.customers) ? unit.customers : []
        })) : []
      }));
      
      return data;
    } catch (error) {
      throw error;
    }
  },

  // Check Customer Status
  checkCustomerStatus: async (customerId) => {
    try {
      const response = await api.get(`/api/customer-status/${customerId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Start Group Timer
  startGroupTimer: async (customerId, unitId) => {
    try {
      const response = await api.post('/api/start-group-timer', {
        customer_id: customerId,
        unit_id: unitId
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Process Payment
  processPayment: async (customerId, unitId) => {
    try {
      const response = await api.post('/api/process-payment', {
        customer_id: customerId,
        unit_id: unitId
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
