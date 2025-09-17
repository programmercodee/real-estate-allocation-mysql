// src/components/CustomerDashboard.jsx - LOOP-FREE VERSION
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Building2, Clock, Users, IndianRupee, MapPin, Award, Timer, RefreshCw, Zap, Wifi, WifiOff } from 'lucide-react';
import { apiService } from '../services/api';

const CustomerDashboard = ({ customer: initialCustomer, unit: initialUnit, competition: initialCompetition, onLogout, websocketUrl, timerInfo }) => {
  const [customer, setCustomer] = useState(initialCustomer);
  const [unit, setUnit] = useState(initialUnit);
  const [competition, setCompetition] = useState(initialCompetition);
  const [groupTimer, setGroupTimer] = useState(timerInfo?.active ? timerInfo.remaining_time : null);
  const [shuffleCountdown, setShuffleCountdown] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [roomMembers, setRoomMembers] = useState(competition.length);
  const [timerStartedBy, setTimerStartedBy] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // 🔥 STABLE REFS - NO RECREATION
  const websocketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const connectionAttempts = useRef(0);
  const maxAttempts = 3;
  const isCleanupRef = useRef(false);
  const mountedRef = useRef(true);
  const currentWebsocketUrl = useRef(websocketUrl);
  const currentCustomerId = useRef(customer.id);
  const currentUnitId = useRef(unit.id);

  // Update refs when props change
  useEffect(() => {
    currentWebsocketUrl.current = websocketUrl;
    currentCustomerId.current = customer.id;
    currentUnitId.current = unit.id;
  }, [websocketUrl, customer.id, unit.id]);

  // 🔥 SIMPLE MESSAGE HANDLER - NO DEPENDENCIES
  const handleMessage = useRef((data) => {
    if (isCleanupRef.current || !mountedRef.current) return;

    console.log('📨 Message:', data.type);

    switch (data.type) {
      case 'room_joined':
        setRoomMembers(data.room_members || 0);
        setMessage(`✅ Connected! Room has ${data.room_members || 0} members`);
        break;

      case 'room_member_joined':
      case 'room_member_left':
        if (data.room_members !== undefined) {
          setRoomMembers(data.room_members);
        }
        if (data.message) {
          setMessage(data.message);
        }
        break;

      case 'group_timer_started':
        setGroupTimer(data.duration || 120);
        setTimerStartedBy(data.started_by_customer);
        if (data.started_by_customer !== currentCustomerId.current) {
          setMessage('⏰ Timer started by another customer!');
        }
        break;

      case 'timer_sync':
        setGroupTimer(data.remaining_time);
        break;

      case 'timer_expired':
        setGroupTimer(null);
        setMessage('⏰ Time expired!');
        break;

      case 'payment_success':
        setMessage(data.message);
        setCustomer(prev => ({ ...prev, status: 'allocated' }));
        setGroupTimer(null);
        break;

      case 'payment_completed_by_competitor':
        setMessage(data.message);
        setShuffleCountdown(data.shuffle_countdown);
        setGroupTimer(null);
        break;

      case 'shuffle_countdown':
        setShuffleCountdown(data.remaining_seconds);
        setMessage(data.message);
        break;

      case 'shuffle_starting':
        setMessage(data.message);
        setShuffleCountdown(null);
        setIsUpdating(true);
        break;

      case 'shuffle_completed_seamless':
        // Simple update without complex logic
        if (data.new_unit) {
          setUnit(data.new_unit);
        }
        if (data.new_competition) {
          setCompetition(data.new_competition);
          setRoomMembers(data.new_competition.length);
        }
        setGroupTimer(null);
        setShuffleCountdown(null);
        setIsUpdating(false);
        setMessage(`✅ Moved to ${data.new_unit?.unit_code || 'new unit'}!`);
        break;

      case 'group_refreshed':
        if (data.updated_competition) {
          setCompetition(data.updated_competition);
          setRoomMembers(data.updated_competition.length);
        }
        if (data.message) {
          setMessage(data.message);
        }
        break;

      case 'pong':
        console.log('🏓 Pong received');
        break;

      default:
        console.log('⚠️ Unknown message:', data.type);
        break;
    }
  });

  // 🔥 STABLE CONNECTION FUNCTION - NO STATE DEPENDENCIES
  const connectWebSocket = useRef(() => {
    if (isCleanupRef.current || !mountedRef.current || !currentWebsocketUrl.current) {
      console.log('🚫 Connection aborted');
      return;
    }

    if (connectionAttempts.current >= maxAttempts) {
      console.log('❌ Max attempts reached');
      setConnectionStatus('failed');
      return;
    }

    console.log(`🔄 Connection attempt ${connectionAttempts.current + 1}/${maxAttempts}`);
    setConnectionStatus('connecting');
    connectionAttempts.current++;

    try {
      const ws = new WebSocket(currentWebsocketUrl.current);
      websocketRef.current = ws;

      const connectionTimeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          console.log('⏰ Connection timeout');
          ws.close();
        }
      }, 5000);

      ws.onopen = () => {
        clearTimeout(connectionTimeout);
        
        if (isCleanupRef.current || !mountedRef.current) {
          ws.close(1000);
          return;
        }

        console.log('✅ WebSocket connected');
        setConnectionStatus('connected');
        connectionAttempts.current = 0;

        // Send connection test
        try {
          ws.send(JSON.stringify({
            type: 'connection_test',
            customer_id: currentCustomerId.current,
            unit_id: currentUnitId.current,
            timestamp: Date.now()
          }));
        } catch (error) {
          console.error('Failed to send test message:', error);
        }
      };

      ws.onmessage = (event) => {
        if (isCleanupRef.current || !mountedRef.current) return;

        try {
          const data = JSON.parse(event.data);
          handleMessage.current(data);
        } catch (error) {
          console.error('Message parse error:', error);
        }
      };

      ws.onclose = (event) => {
        clearTimeout(connectionTimeout);
        
        if (isCleanupRef.current || !mountedRef.current) {
          console.log('✅ Clean close');
          return;
        }

        console.log(`❌ WebSocket closed: ${event.code}`);
        setConnectionStatus('disconnected');

        // Reconnect only for abnormal closures
        if (event.code !== 1000 && connectionAttempts.current < maxAttempts) {
          const delay = 3000; // Fixed 3 second delay
          console.log(`🔄 Reconnecting in ${delay}ms...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            if (!isCleanupRef.current && mountedRef.current) {
              connectWebSocket.current();
            }
          }, delay);
        } else if (connectionAttempts.current >= maxAttempts) {
          setConnectionStatus('failed');
        }
      };

      ws.onerror = (error) => {
        clearTimeout(connectionTimeout);
        if (!isCleanupRef.current && mountedRef.current) {
          console.error('WebSocket error:', error);
          setConnectionStatus('failed');
        }
      };

    } catch (error) {
      console.error('Connection creation error:', error);
      setConnectionStatus('failed');
    }
  });

  // 🔥 STABLE CLEANUP FUNCTION - NO STATE DEPENDENCIES  
  const cleanupConnection = useRef(() => {
    console.log('🧹 Cleanup starting...');
    isCleanupRef.current = true;

    // Clear timeouts
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // Close WebSocket
    if (websocketRef.current) {
      const ws = websocketRef.current;
      websocketRef.current = null;

      ws.onopen = null;
      ws.onmessage = null;
      ws.onclose = null;
      ws.onerror = null;

      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        try {
          ws.close(1000);
        } catch (error) {
          console.warn('Cleanup close error:', error);
        }
      }
    }

    setConnectionStatus('disconnected');
    console.log('✅ Cleanup complete');
  });

  // 🔥 SIMPLE CONNECTION EFFECT - MINIMAL DEPENDENCIES
  useEffect(() => {
    console.log(`🔌 Connection effect for customer ${customer.id}`);
    mountedRef.current = true;
    isCleanupRef.current = false;

    if (websocketUrl) {
      // Simple delay and connect
      const timer = setTimeout(() => {
        if (mountedRef.current && !isCleanupRef.current) {
          connectWebSocket.current();
        }
      }, 2000); // 2 second delay

      return () => {
        console.log('🧹 Effect cleanup');
        mountedRef.current = false;
        clearTimeout(timer);
        cleanupConnection.current();
      };
    }

    return () => {
      mountedRef.current = false;
      cleanupConnection.current();
    };
  }, [websocketUrl, customer.id]); // 🔥 ONLY PRIMITIVE DEPENDENCIES

  // Component unmount effect
  useEffect(() => {
    return () => {
      console.log('🧹 Component unmount');
      mountedRef.current = false;
      isCleanupRef.current = true;
    };
  }, []);

  // Timer countdown effect
  useEffect(() => {
    if (groupTimer && groupTimer > 0) {
      const interval = setInterval(() => {
        setGroupTimer(prev => prev > 1 ? prev - 1 : null);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [groupTimer]);

  // 🔥 MANUAL RETRY FUNCTION
  const retryConnection = () => {
    console.log('🔄 Manual retry');
    connectionAttempts.current = 0;
    setConnectionStatus('disconnected');
    
    // Clean up first
    cleanupConnection.current();
    
    // Reset flags
    setTimeout(() => {
      isCleanupRef.current = false;
      if (mountedRef.current) {
        connectWebSocket.current();
      }
    }, 1000);
  };

  // Force refresh function
  const forceRefresh = async () => {
    setLoading(true);
    try {
      const data = await apiService.checkCustomerStatus(customer.id);
      if (data.status_changed && data.unit) {
        setUnit(data.unit);
        setCompetition(data.competition || []);
        setCustomer(data.customer);
        setMessage('🔄 Refreshed successfully!');
      } else {
        setMessage('ℹ️ No updates available');
      }
    } catch (error) {
      setMessage('❌ Refresh failed');
    } finally {
      setLoading(false);
    }
  };

  // API functions
  const startGroupTimer = async () => {
    if (loading || groupTimer) return;
    setLoading(true);
    try {
      const result = await apiService.startGroupTimer(customer.id, unit.id);
      if (result.success) {
        setGroupTimer(result.remaining_time);
        setMessage('🚀 Timer started!');
        setTimerStartedBy(customer.id);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const processPayment = async () => {
    if (!groupTimer || groupTimer <= 0) return;
    setLoading(true);
    try {
      const result = await apiService.processPayment(customer.id, unit.id);
      if (result.success) {
        setMessage('🎉 Payment successful!');
        setCustomer(prev => ({ ...prev, status: 'allocated' }));
        setGroupTimer(null);
      } else {
        setMessage(`❌ Payment failed: ${result.message}`);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const ConnectionStatus = () => {
    const statusConfig = {
      connected: { icon: Wifi, color: 'text-green-600', text: '🟢 Connected' },
      connecting: { icon: RefreshCw, color: 'text-yellow-600', text: '🟡 Connecting...' },
      disconnected: { icon: WifiOff, color: 'text-gray-500', text: '⚫ Disconnected' },
      failed: { icon: WifiOff, color: 'text-red-600', text: '🔴 Failed' }
    };

    const config = statusConfig[connectionStatus];
    const Icon = config.icon;

    return (
      <div className="flex items-center space-x-2">
        <Icon className={`h-4 w-4 ${config.color} ${connectionStatus === 'connecting' ? 'animate-spin' : ''}`} />
        <span className={`text-sm ${config.color}`}>{config.text}</span>
      </div>
    );
  };

  const UnitDebugInfo = () => {
    if (process.env.NODE_ENV !== 'development') return null;

    return (
      <div className="fixed bottom-4 right-4 bg-black bg-opacity-90 text-white p-3 rounded text-xs max-w-sm">
        <div><strong>🔍 Debug Info:</strong></div>
        <div>Unit: <span className="text-yellow-300">{unit.unit_code}</span></div>
        <div>Competition: {competition.length} | Room: {roomMembers}</div>
        <div>Status: <span className={connectionStatus === 'connected' ? 'text-green-400' : 'text-red-400'}>{connectionStatus}</span></div>
        <div>Attempts: {connectionAttempts.current}/{maxAttempts}</div>
        <div>Mounted: {mountedRef.current ? '✅' : '❌'}</div>
        <div>Cleanup: {isCleanupRef.current ? '❌' : '✅'}</div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Welcome, {customer.name}</h1>
              <p className="text-gray-600">
                GHNG: {customer.ghng_number} | Status: <span className="font-semibold text-blue-600">{customer.status}</span>
              </p>
              <div className="flex items-center space-x-4 mt-2 text-sm">
                <span>🏠 Unit {unit.id}</span>
                <span>👥 {roomMembers} members</span>
                <ConnectionStatus />
                <span className="text-gray-400">
                  Attempts: {connectionAttempts.current}/{maxAttempts}
                </span>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={forceRefresh}
                disabled={loading}
                className="px-3 py-1 text-xs text-purple-600 border border-purple-300 rounded hover:bg-purple-50 disabled:opacity-50"
              >
                {loading ? 'Refreshing...' : 'Force Refresh'}
              </button>
              
              {(connectionStatus === 'failed' || connectionStatus === 'disconnected') && (
                <button
                  onClick={retryConnection}
                  className="px-3 py-1 text-xs text-blue-600 border border-blue-300 rounded hover:bg-blue-50"
                >
                  Retry
                </button>
              )}
              
              <button
                onClick={onLogout}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Connection Status */}
        {connectionStatus !== 'connected' && (
          <div className={`rounded-lg p-4 mb-6 ${connectionStatus === 'failed' ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200'}`}>
            <div className="flex items-center space-x-2">
              <WifiOff className={`h-5 w-5 ${connectionStatus === 'failed' ? 'text-red-600' : 'text-yellow-600'}`} />
              <p className={`font-medium ${connectionStatus === 'failed' ? 'text-red-800' : 'text-yellow-800'}`}>
                {connectionStatus === 'failed'
                  ? '❌ Connection failed - Try "Retry" button'
                  : '⏳ Connecting to real-time updates...'}
              </p>
            </div>
          </div>
        )}

        {/* Group Timer */}
        {groupTimer && (
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg shadow-lg p-6 mb-6">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-3 mb-2">
                <Zap className="h-8 w-8" />
                <h2 className="text-2xl font-bold">TIMER ACTIVE</h2>
              </div>
              <div className="text-6xl font-bold">{formatTime(groupTimer)}</div>
              <p className="text-blue-100 mt-2">Race to pay!</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Unit Details */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Building2 className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-semibold">Your Unit</h2>
            </div>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Award className="h-4 w-4 text-blue-500" />
                <span>Tower:</span>
                <span className="font-semibold text-blue-600">{unit.tower_name}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>Floor: <strong>{unit.floor_number}</strong></div>
                <div>Band: <strong className="text-purple-600">{unit.band}</strong></div>
                <div>Unit: <strong>{unit.unit_number}</strong></div>
                <div>Size: <strong>{unit.size_sqft} sqft</strong></div>
              </div>
              <div className="flex items-center space-x-2 pt-3 border-t">
                <IndianRupee className="h-5 w-5 text-green-600" />
                <span className="text-xl font-bold text-green-600">₹{unit.price.toLocaleString()}</span>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg text-sm">
                <strong>Unit Code:</strong> {unit.unit_code}
              </div>
            </div>
          </div>

          {/* Competition */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Users className="h-6 w-6 text-orange-600" />
              <h2 className="text-xl font-semibold">Your Group ({competition.length})</h2>
            </div>
            <div className="space-y-3">
              {competition.map((comp, index) => (
                <div key={comp.customer_id || index} className={`flex items-center justify-between p-3 rounded-lg ${comp.customer_id === customer.id ? 'bg-blue-50 border-2 border-blue-200' : 'bg-gray-50'}`}>
                  <div>
                    <div className="font-medium">{comp.customer_name} {comp.customer_id === customer.id && '(You)'}</div>
                    <div className="text-sm text-gray-600">{comp.ghng_number}</div>
                  </div>
                  <div className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                    #{comp.group_position || index + 1}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-white rounded-lg shadow-md p-6 mt-6">
          <div className="text-center space-y-4">
            {!groupTimer && customer.status === 'pre_allocated' && (
              <div>
                <p className="text-gray-600 mb-4">Start the 2-minute group timer</p>
                <button
                  onClick={startGroupTimer}
                  disabled={loading}
                  className={`inline-flex items-center px-8 py-4 text-lg font-medium rounded-lg text-white ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  <Timer className="h-6 w-6 mr-2" />
                  {loading ? 'Starting...' : 'Start Timer'}
                </button>
              </div>
            )}

            {groupTimer && groupTimer > 0 && customer.status === 'pre_allocated' && (
              <div>
                <p className="text-gray-600 mb-4">Timer active! Click to secure unit</p>
                <button
                  onClick={processPayment}
                  disabled={loading}
                  className={`inline-flex items-center px-8 py-4 text-xl font-bold rounded-lg text-white ${loading ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700 animate-pulse'}`}
                >
                  <IndianRupee className="h-8 w-8 mr-2" />
                  {loading ? 'Processing...' : 'PAY NOW!'}
                </button>
              </div>
            )}

            {customer.status === 'allocated' && (
              <div className="space-y-4">
                <div className="text-8xl">🎉</div>
                <h3 className="text-3xl font-bold text-green-600">WINNER!</h3>
                <div className="bg-green-100 p-4 rounded-lg">
                  <p className="text-green-800 font-bold">Unit: {unit.unit_code}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Messages */}
        {message && (
          <div className="bg-white rounded-lg shadow-md p-4 mt-6 border-l-4 border-blue-500">
            <p className="font-medium">{message}</p>
          </div>
        )}
      </div>
      
      <UnitDebugInfo />
    </div>
  );
};

export default CustomerDashboard;
