import React, { useEffect, useState } from 'react';
import api from '../../lib/axios';
import AddressSearch from '../../components/AddressSearch';
import DeliveryMap from '../../components/DeliveryMap';

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['pending', 'in_progress', 'delivered'];

const priorityColor = {
  low: 'bg-gray-800 text-gray-300',
  medium: 'bg-yellow-900 text-yellow-300',
  high: 'bg-red-900 text-red-300',
};

const statusColor = {
  pending: 'bg-gray-800 text-gray-300',
  in_progress: 'bg-blue-900 text-blue-300',
  delivered: 'bg-green-900 text-green-300',
};

const emptyForm = { address: '', coordinates: null, priority: 'medium', deadline: '', notes: '' };

export default function Deliveries() {
  const [deliveries, setDeliveries] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Search + filter state
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterAgent, setFilterAgent] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const fetchAll = async () => {
    try {
      const [dRes, uRes] = await Promise.all([
        api.get('/deliveries'),
        api.get('/users'),
      ]);
      setDeliveries(dRes.data);
      setAgents(uRes.data.filter(u => u.role === 'agent'));
    } catch {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.coordinates) {
      alert('Please select an address from the dropdown to get coordinates');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/deliveries', form);
      setDeliveries(prev => [data, ...prev]);
      setForm(emptyForm);
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create delivery');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const { data } = await api.patch(`/deliveries/${id}`, { status });
      setDeliveries(prev => prev.map(d => d._id === id ? data : d));
    } catch {
      alert('Failed to update status');
    }
  };

  const handleAssign = async (deliveryId, agentId) => {
    try {
      const { data } = await api.post('/assign', { deliveryId, agentId });
      setDeliveries(prev => prev.map(d => d._id === deliveryId ? data : d));
    } catch {
      alert('Failed to assign agent');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this delivery?')) return;
    try {
      await api.delete(`/deliveries/${id}`);
      setDeliveries(prev => prev.filter(d => d._id !== id));
    } catch {
      alert('Failed to delete delivery');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setFilterStatus('all');
    setFilterPriority('all');
    setFilterAgent('all');
    setSortBy('newest');
  };

  // Apply search + filters + sort
  const filtered = deliveries
    .filter(d => {
      const matchSearch = search === '' ||
        d.address.toLowerCase().includes(search.toLowerCase()) ||
        d.notes?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'all' || d.status === filterStatus;
      const matchPriority = filterPriority === 'all' || d.priority === filterPriority;
      const matchAgent = filterAgent === 'all' ||
        (filterAgent === 'unassigned' && !d.assignedAgent) ||
        d.assignedAgent?._id === filterAgent;
      return matchSearch && matchStatus && matchPriority && matchAgent;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'priority') {
        const order = { high: 0, medium: 1, low: 2 };
        return order[a.priority] - order[b.priority];
      }
      if (sortBy === 'deadline') {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      }
      return 0;
    });

  const hasActiveFilters = search || filterStatus !== 'all' ||
    filterPriority !== 'all' || filterAgent !== 'all' || sortBy !== 'newest';

  if (loading) return <p className="text-gray-400">Loading deliveries...</p>;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Deliveries</h2>
          <p className="text-gray-400 text-sm mt-0.5">
            {filtered.length} of {deliveries.length} shown
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowMap(!showMap)}
            className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            {showMap ? 'Hide Map' : 'Show Map'}
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            {showForm ? 'Cancel' : '+ New Delivery'}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      {/* Map */}
      {showMap && (
        <div className="mb-6">
          <DeliveryMap deliveries={filtered} />
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 space-y-4">
          <h3 className="text-white font-medium">New Delivery</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm text-gray-400 mb-1">Address</label>
              <AddressSearch
                value={form.address}
                onChange={(val) => setForm({ ...form, address: val, coordinates: null })}
                onSelect={({ address, coordinates }) =>
                  setForm({ ...form, address, coordinates })
                }
              />
              {form.coordinates && (
                <p className="text-xs text-green-400 mt-1">
                  Coordinates captured: {form.coordinates.lat.toFixed(4)}, {form.coordinates.lng.toFixed(4)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
              >
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Deadline (optional)</label>
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={e => setForm({ ...form, deadline: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm text-gray-400 mb-1">Notes (optional)</label>
              <input
                type="text"
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Any delivery instructions"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition"
          >
            {submitting ? 'Creating...' : 'Create Delivery'}
          </button>
        </form>
      )}

      {/* Search + filters */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="lg:col-span-2">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search address or notes..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm transition"
            />
          </div>

          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            {STATUSES.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>

          {/* Priority filter */}
          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Priorities</option>
            {PRIORITIES.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Priority (High→Low)</option>
            <option value="deadline">Deadline (Soonest)</option>
          </select>
        </div>

        {/* Agent filter + clear */}
        <div className="flex items-center gap-3 mt-3">
          <select
            value={filterAgent}
            onChange={e => setFilterAgent(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Agents</option>
            <option value="unassigned">Unassigned</option>
            {agents.map(a => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-sm text-gray-400 hover:text-white transition px-3 py-2 rounded-lg hover:bg-gray-800"
            >
              Clear filters
            </button>
          )}

          <span className="text-gray-600 text-sm ml-auto">
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 text-left">
              <th className="px-5 py-3 font-medium">Address</th>
              <th className="px-5 py-3 font-medium">Priority</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Assigned Agent</th>
              <th className="px-5 py-3 font-medium">Deadline</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(d => (
              <tr key={d._id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                <td className="px-5 py-3 text-white max-w-xs truncate">{d.address}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full capitalize ${priorityColor[d.priority]}`}>
                    {d.priority}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <select
                    value={d.status}
                    onChange={e => handleStatusChange(d._id, e.target.value)}
                    className={`text-xs px-2 py-1 rounded-lg border-0 focus:outline-none capitalize cursor-pointer ${statusColor[d.status]}`}
                  >
                    {STATUSES.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </td>
                <td className="px-5 py-3">
                  <select
                    value={d.assignedAgent?._id || ''}
                    onChange={e => handleAssign(d._id, e.target.value)}
                    className="bg-gray-800 border border-gray-700 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-blue-500 max-w-32"
                  >
                    <option value="">Unassigned</option>
                    {agents.map(a => (
                      <option key={a._id} value={a._id}>{a.name}</option>
                    ))}
                  </select>
                </td>
                <td className="px-5 py-3 text-gray-400 text-xs">
                  {d.deadline ? new Date(d.deadline).toLocaleDateString() : '—'}
                </td>
                <td className="px-5 py-3">
                  <button
                    onClick={() => handleDelete(d._id)}
                    className="text-xs text-red-400 hover:text-red-300 transition"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="text-center py-10">
            <p className="text-gray-500">
              {hasActiveFilters ? 'No deliveries match your filters.' : 'No deliveries yet.'}
            </p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-blue-400 hover:text-blue-300 text-sm mt-2 transition"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}