import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axios';
import { getWarehouse } from '../lib/warehouse';
import DeliveryMap from '../components/DeliveryMap';

const statusColor = {
  pending: 'bg-gray-800 text-gray-300',
  in_progress: 'bg-blue-900 text-blue-300',
  delivered: 'bg-green-900 text-green-300',
};

const priorityColor = {
  low: 'bg-gray-800 text-gray-300',
  medium: 'bg-yellow-900 text-yellow-300',
  high: 'bg-red-900 text-red-300',
};

const priorityOrder = { high: 0, medium: 1, low: 2 };

export default function AgentPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [optimizedRoute, setOptimizedRoute] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(true);

  const fetchDeliveries = async () => {
    const res = await api.get('/deliveries');
    setDeliveries(res.data);
    return res.data;
  };

  const fetchRoute = async () => {
    setLoadingRoute(true);
    try {
      const warehouse = await getWarehouse();
      const { data } = await api.post('/optimize-route', {
        warehouseLocation: warehouse
      });
      setOptimizedRoute(data);
    } catch {
      setOptimizedRoute(null);
    } finally {
      setLoadingRoute(false);
    }
  };

  useEffect(() => {
    Promise.all([fetchDeliveries(), fetchRoute()])
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const markInProgress = async (id) => {
    setUpdatingId(id);
    try {
      const { data } = await api.patch(`/deliveries/${id}`, { status: 'in_progress' });
      setDeliveries(prev => prev.map(d => d._id === id ? data : d));
      await fetchRoute();
    } catch {
      alert('Failed to update delivery');
    } finally {
      setUpdatingId(null);
    }
  };

  const markDelivered = async (id) => {
    setUpdatingId(id);
    try {
      const { data } = await api.patch(`/deliveries/${id}`, { status: 'delivered' });
      setDeliveries(prev => prev.map(d => d._id === id ? data : d));
      await fetchRoute();
    } catch {
      alert('Failed to update delivery');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = (() => {
    let list = [...deliveries];

    if (filter !== 'all') {
      list = list.filter(d => d.status === filter);
    }

    if (optimizedRoute?.optimizedRoute && filter === 'all') {
      const routeOrder = {};
      optimizedRoute.optimizedRoute.forEach((d, i) => {
        routeOrder[d._id] = i;
      });
      list.sort((a, b) => {
        if (a.status === 'delivered' && b.status !== 'delivered') return 1;
        if (b.status === 'delivered' && a.status !== 'delivered') return -1;
        const aIdx = routeOrder[a._id] ?? 999;
        const bIdx = routeOrder[b._id] ?? 999;
        return aIdx - bIdx;
      });
    } else {
      list.sort((a, b) => {
        if (a.status === 'delivered' && b.status !== 'delivered') return 1;
        if (b.status === 'delivered' && a.status !== 'delivered') return -1;
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });
    }

    return list;
  })();

  const stats = {
    total: deliveries.length,
    pending: deliveries.filter(d => d.status === 'pending').length,
    inProgress: deliveries.filter(d => d.status === 'in_progress').length,
    delivered: deliveries.filter(d => d.status === 'delivered').length,
  };

  return (
    <div className="min-h-screen bg-gray-950">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-lg">SDMS — Agent Panel</h1>
          <p className="text-gray-500 text-xs mt-0.5">Smart Delivery Management</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-white text-sm font-medium">{user?.name}</p>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-900 text-blue-300">Agent</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-400 hover:text-red-400 transition px-3 py-2 rounded-lg hover:bg-gray-800"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="p-6 max-w-6xl mx-auto">
        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Assigned', value: stats.total, color: 'text-white' },
            { label: 'Pending', value: stats.pending, color: 'text-yellow-400' },
            { label: 'In Progress', value: stats.inProgress, color: 'text-blue-400' },
            { label: 'Delivered', value: stats.delivered, color: 'text-green-400' },
          ].map(card => (
            <div key={card.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <p className="text-gray-400 text-sm">{card.label}</p>
              <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* Route section */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-white font-medium">Today's Optimized Route</h3>
              <p className="text-gray-500 text-xs mt-0.5">Nearest Neighbor + 2-Opt optimization</p>
            </div>
            {optimizedRoute && (
              <div className="flex gap-4 text-right">
                <div>
                  <p className="text-gray-500 text-xs">Stops</p>
                  <p className="text-white font-bold">{optimizedRoute.stats.totalDeliveries}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Distance</p>
                  <p className="text-white font-bold">{optimizedRoute.stats.optimizedDistance} km</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Saved</p>
                  <p className="text-green-400 font-bold">{optimizedRoute.stats.efficiencyGain}%</p>
                </div>
              </div>
            )}
          </div>

          {loadingRoute && <p className="text-gray-400 text-sm py-4">Loading your route...</p>}

          {!loadingRoute && !optimizedRoute && (
            <p className="text-gray-500 text-sm py-4">
              No active deliveries with coordinates found.
            </p>
          )}

          {!loadingRoute && optimizedRoute && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <DeliveryMap
                  deliveries={optimizedRoute.optimizedRoute}
                  routePoints={optimizedRoute.routePoints}
                />
              </div>

              <div className="space-y-2 overflow-y-auto max-h-96">
                <p className="text-gray-400 text-xs uppercase tracking-wide mb-3">Stop Order</p>

                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-gray-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    W
                  </span>
                  <div className="flex-1 bg-gray-800 rounded-lg px-4 py-2.5">
                    <p className="text-gray-300 text-sm font-medium">Warehouse (Start)</p>
                    <p className="text-gray-500 text-xs">Jaipur, Rajasthan</p>
                  </div>
                </div>

                <div className="ml-3 text-gray-600 text-xs pl-0.5">↓</div>

                {optimizedRoute.optimizedRoute.map((d, i) => (
                  <React.Fragment key={d._id}>
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 ${
                        d.status === 'delivered' ? 'bg-green-600' :
                        d.status === 'in_progress' ? 'bg-blue-600' : 'bg-gray-600'
                      }`}>
                        {i + 1}
                      </span>
                      <div className={`flex-1 rounded-lg px-4 py-2.5 border ${
                        d.status === 'delivered'
                          ? 'bg-green-900/20 border-green-800'
                          : d.status === 'in_progress'
                          ? 'bg-blue-900/20 border-blue-800'
                          : 'bg-gray-800 border-gray-700'
                      }`}>
                        <p className="text-white text-sm font-medium truncate">{d.address}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-gray-500 text-xs capitalize">{d.priority} priority</span>
                          <span className="text-gray-600 text-xs">·</span>
                          <span className={`text-xs capitalize ${
                            d.status === 'delivered' ? 'text-green-400' :
                            d.status === 'in_progress' ? 'text-blue-400' : 'text-gray-400'
                          }`}>
                            {d.status === 'delivered' ? '✓ Delivered' : d.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>
                    {i < optimizedRoute.optimizedRoute.length - 1 && (
                      <div className="ml-3 text-gray-600 text-xs pl-0.5">↓</div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {['all', 'pending', 'in_progress', 'delivered'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-sm px-3 py-1.5 rounded-lg transition capitalize ${
                filter === f ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading && <p className="text-gray-400">Loading your deliveries...</p>}

        {!loading && filtered.length === 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
            <p className="text-gray-500">No deliveries found.</p>
          </div>
        )}

        <div className="space-y-3">
          {filtered.map((d, index) => (
            <div
              key={d._id}
              className={`bg-gray-900 border rounded-xl p-5 flex flex-col md:flex-row md:items-center gap-4 transition hover:border-gray-700 ${
                d.status === 'delivered' ? 'border-gray-800 opacity-60' :
                d.status === 'in_progress' ? 'border-blue-800' : 'border-gray-800'
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {filter === 'all' && d.status !== 'delivered' && (
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">
                      Stop {index + 1}
                    </span>
                  )}
                  {index === 0 && filter === 'all' && d.status !== 'delivered' && (
                    <span className="text-xs bg-blue-900 text-blue-300 px-2 py-0.5 rounded-full font-medium">
                      Next up
                    </span>
                  )}
                </div>
                <p className="text-white font-medium truncate">{d.address}</p>
                {d.notes && <p className="text-gray-500 text-sm mt-0.5">{d.notes}</p>}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${priorityColor[d.priority]}`}>
                    {d.priority}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColor[d.status]}`}>
                    {d.status.replace('_', ' ')}
                  </span>
                  {d.deadline && (
                    <span className="text-xs text-gray-500">
                      Due: {new Date(d.deadline).toLocaleDateString()}
                    </span>
                  )}
                  {d.coordinates?.lat && (
                    <span className="text-xs text-green-600">● Has location</span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 shrink-0">
                {d.status === 'pending' && (
                  <button
                    onClick={() => markInProgress(d._id)}
                    disabled={updatingId === d._id}
                    className="text-sm bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg transition"
                  >
                    {updatingId === d._id ? '...' : 'Start'}
                  </button>
                )}
                {d.status === 'in_progress' && (
                  <button
                    onClick={() => markDelivered(d._id)}
                    disabled={updatingId === d._id}
                    className="text-sm bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg transition"
                  >
                    {updatingId === d._id ? '...' : 'Mark Delivered'}
                  </button>
                )}
                {d.status === 'delivered' && (
                  <span className="text-sm text-green-400 px-4 py-2">✓ Delivered</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}