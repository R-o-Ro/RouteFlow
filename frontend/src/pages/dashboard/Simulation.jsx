import React, { useState } from 'react';
import api from '../../lib/axios';
import { getWarehouse } from '../../lib/warehouse';
import DeliveryMap from '../../components/DeliveryMap';

export default function Simulation() {
  const [count, setCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setComparison(null);
    setGenerated(null);
    setStep(0);
    try {
      const { data } = await api.post('/simulation/generate', { count });
      setGenerated(data);
      setStep(1);
    } catch (err) {
      setError(err.response?.data?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleOptimize = async () => {
    setOptimizing(true);
    setError('');
    try {
      const warehouse = await getWarehouse();
      const { data } = await api.post('/optimize-route', {
        warehouseLocation: warehouse
      });
      setComparison(data);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Optimization failed');
    } finally {
      setOptimizing(false);
    }
  };

  const handleClear = async () => {
    if (!confirm('Clear all simulated deliveries?')) return;
    setClearing(true);
    try {
      const { data } = await api.delete('/simulation/clear');
      alert(data.message);
      setGenerated(null);
      setComparison(null);
      setStep(0);
    } catch (err) {
      setError(err.response?.data?.message || 'Clear failed');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-1">Simulation Mode</h2>
      <p className="text-gray-400 mb-6">
        Generate random deliveries and compare optimized vs unoptimized routes.
      </p>

      {/* Step indicators */}
      <div className="flex items-center gap-3 mb-6">
        {['Generate', 'Optimize', 'Compare'].map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-2 text-sm ${step >= i ? 'text-white' : 'text-gray-600'}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step > i ? 'bg-green-600' : step === i ? 'bg-blue-600' : 'bg-gray-800'
              }`}>
                {step > i ? '✓' : i + 1}
              </span>
              {s}
            </div>
            {i < 2 && <div className={`flex-1 h-px ${step > i ? 'bg-green-600' : 'bg-gray-800'}`} />}
          </React.Fragment>
        ))}
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Number of deliveries (1–50)</label>
            <input
              type="number"
              min="1"
              max="50"
              value={count}
              onChange={e => setCount(parseInt(e.target.value))}
              className="w-32 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-lg transition"
          >
            {generating ? 'Generating...' : '1. Generate'}
          </button>
          <button
            onClick={handleOptimize}
            disabled={optimizing || step < 1}
            className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-lg transition"
          >
            {optimizing ? 'Optimizing...' : '2. Optimize Route'}
          </button>
          <button
            onClick={handleClear}
            disabled={clearing}
            className="bg-red-900 hover:bg-red-800 disabled:opacity-50 text-red-300 font-medium px-5 py-2.5 rounded-lg transition ml-auto"
          >
            {clearing ? 'Clearing...' : 'Clear Simulated'}
          </button>
        </div>
        {generated && (
          <p className="text-green-400 text-sm mt-3">
            ✓ {generated.message} — now click Optimize Route
          </p>
        )}
      </div>

      {comparison && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <p className="text-gray-400 text-sm mb-1">Original Distance</p>
              <p className="text-3xl font-bold text-white">{comparison.stats.originalDistance} km</p>
              <p className="text-gray-500 text-xs mt-1">Unoptimized order</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <p className="text-gray-400 text-sm mb-1">Optimized Distance</p>
              <p className="text-3xl font-bold text-blue-400">{comparison.stats.optimizedDistance} km</p>
              <p className="text-gray-500 text-xs mt-1">Nearest Neighbor + 2-Opt</p>
            </div>
            <div className="bg-green-900/30 border border-green-700 rounded-xl p-6">
              <p className="text-gray-400 text-sm mb-1">Distance Saved</p>
              <p className="text-3xl font-bold text-green-400">{comparison.stats.distanceSaved} km</p>
              <p className="text-green-500 text-xs mt-1">{comparison.stats.efficiencyGain}% efficiency gain</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <p className="text-gray-400 text-xs uppercase tracking-wide mb-1">After Nearest Neighbor</p>
              <p className="text-xl font-bold text-white">{comparison.stats.nnDistance} km</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <p className="text-gray-400 text-xs uppercase tracking-wide mb-1">After 2-Opt</p>
              <p className="text-xl font-bold text-white">{comparison.stats.optimizedDistance} km</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <p className="text-gray-400 text-xs uppercase tracking-wide mb-1">2-Opt Improvement</p>
              <p className="text-xl font-bold text-purple-400">{comparison.stats.nnImprovement}%</p>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
            <h3 className="text-white font-medium mb-3">
              Optimized Route — {comparison.stats.totalDeliveries} stops
            </h3>
            <DeliveryMap
              deliveries={comparison.optimizedRoute}
              routePoints={comparison.routePoints}
            />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
              <h3 className="text-white font-medium">Optimized Stop Order</h3>
              <span className="text-gray-500 text-sm">{comparison.stats.twoOptPasses} 2-Opt passes</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 text-left">
                  <th className="px-5 py-3 font-medium">Stop</th>
                  <th className="px-5 py-3 font-medium">Address</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Agent</th>
                </tr>
              </thead>
              <tbody>
                {comparison.optimizedRoute.map((d, i) => (
                  <tr key={d._id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                    <td className="px-5 py-3">
                      <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-white max-w-xs truncate">{d.address}</td>
                    <td className="px-5 py-3 capitalize text-gray-400">{d.priority}</td>
                    <td className="px-5 py-3 text-gray-400">{d.assignedAgent?.name || 'Unassigned'}</td>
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