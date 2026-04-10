import React, { useState, useEffect } from 'react';
import api from '../../lib/axios';
import { getWarehouse } from '../../lib/warehouse';
import DeliveryMap from '../../components/DeliveryMap';

export default function RouteOptimizer() {
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [warehouse, setWarehouse] = useState({ lat: 26.9124, lng: 75.7873 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/users').then(res => {
      setAgents(res.data.filter(u => u.role === 'agent'));
    });
    getWarehouse().then(w => setWarehouse(w));
  }, []);

  const handleOptimize = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.post('/optimize-route', {
        agentId: selectedAgent || undefined,
        warehouseLocation: warehouse
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Optimization failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-1">Route Optimizer</h2>
      <p className="text-gray-400 mb-6">
        Optimize delivery routes using Nearest Neighbor + 2-Opt improvement.
      </p>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Filter by Agent</label>
            <select
              value={selectedAgent}
              onChange={e => setSelectedAgent(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All agents</option>
              {agents.map(a => (
                <option key={a._id} value={a._id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Warehouse Lat</label>
            <input
              type="number"
              step="0.0001"
              value={warehouse.lat}
              onChange={e => setWarehouse({ ...warehouse, lat: parseFloat(e.target.value) })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Warehouse Lng</label>
            <input
              type="number"
              step="0.0001"
              value={warehouse.lng}
              onChange={e => setWarehouse({ ...warehouse, lng: parseFloat(e.target.value) })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <button
          onClick={handleOptimize}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium px-6 py-2.5 rounded-lg transition"
        >
          {loading ? 'Optimizing...' : 'Optimize Route'}
        </button>

        {error && <p className="text-red-400 mt-3 text-sm">{error}</p>}
      </div>

      {result && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            {[
              { label: 'Deliveries', value: result.stats.totalDeliveries },
              { label: 'Original Distance', value: `${result.stats.originalDistance} km` },
              { label: 'After Nearest Neighbor', value: `${result.stats.nnDistance} km` },
              { label: 'After 2-Opt', value: `${result.stats.optimizedDistance} km` },
              { label: '2-Opt Improvement', value: `${result.stats.nnImprovement}%` },
              { label: 'Total Efficiency Gain', value: `${result.stats.efficiencyGain}%`, highlight: true },
            ].map(stat => (
              <div
                key={stat.label}
                className={`rounded-xl p-5 border ${
                  stat.highlight ? 'bg-blue-900/30 border-blue-700' : 'bg-gray-900 border-gray-800'
                }`}
              >
                <p className="text-gray-400 text-sm">{stat.label}</p>
                <p className={`text-2xl font-bold mt-1 ${stat.highlight ? 'text-blue-300' : 'text-white'}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
            <h3 className="text-white font-medium mb-3">Optimized Route Map</h3>
            <DeliveryMap
              deliveries={result.optimizedRoute}
              routePoints={result.routePoints}
            />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-800">
              <h3 className="text-white font-medium">Delivery Order</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 text-left">
                  <th className="px-5 py-3 font-medium">Stop</th>
                  <th className="px-5 py-3 font-medium">Address</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Agent</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {result.optimizedRoute.map((d, i) => (
                  <tr key={d._id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                    <td className="px-5 py-3">
                      <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-white max-w-xs truncate">{d.address}</td>
                    <td className="px-5 py-3 text-gray-400 capitalize">{d.priority}</td>
                    <td className="px-5 py-3 text-gray-400">{d.assignedAgent?.name || 'Unassigned'}</td>
                    <td className="px-5 py-3 text-gray-400 capitalize">{d.status.replace('_', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}