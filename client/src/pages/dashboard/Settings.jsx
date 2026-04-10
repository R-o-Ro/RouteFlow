import React, { useEffect, useState } from 'react';
import api from '../../lib/axios';
import DeliveryMap from '../../components/DeliveryMap';
import AddressSearch from '../../components/AddressSearch';

export default function Settings() {
  const [warehouse, setWarehouse] = useState(null);
  const [form, setForm] = useState({ lat: '', lng: '', name: '', address: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/settings/warehouse')
      .then(res => {
        setWarehouse(res.data);
        setForm(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const { data } = await api.patch('/settings/warehouse', form);
      setWarehouse(data);
      setForm(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-gray-400">Loading settings...</p>;

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-1">Settings</h2>
      <p className="text-gray-400 mb-8">Manage warehouse location and system settings.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-white font-medium mb-1">Warehouse Location</h3>
          <p className="text-gray-500 text-sm mb-5">
            This is the starting point for all route optimizations.
          </p>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Warehouse Name</label>
              <input
                type="text"
                value={form.name || ''}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Main Warehouse"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Search Address</label>
              <AddressSearch
                value={form.address || ''}
                onChange={val => setForm({ ...form, address: val })}
                onSelect={({ address, coordinates }) =>
                  setForm({ ...form, address, lat: coordinates.lat, lng: coordinates.lng })
                }
              />
              {form.lat && form.lng && (
                <p className="text-xs text-green-400 mt-1">
                  Coordinates: {parseFloat(form.lat).toFixed(4)}, {parseFloat(form.lng).toFixed(4)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.lat || ''}
                  onChange={e => setForm({ ...form, lat: parseFloat(e.target.value) })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.lng || ''}
                  onChange={e => setForm({ ...form, lng: parseFloat(e.target.value) })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            {saved && (
              <p className="text-green-400 text-sm">✓ Warehouse location saved successfully</p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg transition"
            >
              {saving ? 'Saving...' : 'Save Warehouse Location'}
            </button>
          </form>
        </div>

        {/* Map preview */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-white font-medium mb-4">Current Warehouse on Map</h3>
          {warehouse && (
            <>
              <DeliveryMap
                deliveries={[{
                  _id: 'warehouse',
                  address: warehouse.name || 'Warehouse',
                  coordinates: { lat: warehouse.lat, lng: warehouse.lng },
                  priority: 'high',
                  status: 'pending'
                }]}
                routePoints={[]}
              />
              <div className="mt-4 space-y-1">
                <p className="text-white text-sm font-medium">{warehouse.name || 'Main Warehouse'}</p>
                <p className="text-gray-400 text-sm">{warehouse.address}</p>
                <p className="text-gray-500 text-xs">
                  {warehouse.lat}, {warehouse.lng}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}