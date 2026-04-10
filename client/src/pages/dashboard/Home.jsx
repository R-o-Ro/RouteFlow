import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../lib/axios';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement,
  ArcElement, Tooltip, Legend, Title
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend, Title);

const statCards = (s) => [
  { label: 'Total Deliveries', value: s.total, color: 'text-white' },
  { label: 'Completed', value: s.completed, color: 'text-green-400' },
  { label: 'In Progress', value: s.inProgress, color: 'text-blue-400' },
  { label: 'Pending', value: s.pending, color: 'text-yellow-400' },
  { label: 'Avg Delivery Time', value: `${s.avgDeliveryTime}h`, color: 'text-purple-400' },
  { label: 'Total Agents', value: s.agentCount, color: 'text-gray-300' },
];

export default function DashboardHome() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics')
      .then(res => setAnalytics(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const chartDefaults = {
    plugins: { legend: { labels: { color: '#9ca3af', font: { size: 12 } } } },
    scales: {
      x: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
      y: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' }, beginAtZero: true }
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-1">
        Welcome back, {user?.name}
      </h2>
      <p className="text-gray-400 mb-8 capitalize">Role: {user?.role}</p>

      {loading && <p className="text-gray-400">Loading analytics...</p>}

      {analytics && (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            {statCards(analytics.summary).map(card => (
              <div key={card.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <p className="text-gray-400 text-sm">{card.label}</p>
                <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Deliveries per day — bar chart */}
            <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h3 className="text-white font-medium mb-4">Deliveries — Last 7 Days</h3>
              <Bar
                data={{
                  labels: analytics.last7Days.map(d => d.date.slice(5)),
                  datasets: [{
                    label: 'Deliveries',
                    data: analytics.last7Days.map(d => d.count),
                    backgroundColor: '#3b82f6',
                    borderRadius: 6,
                  }]
                }}
                options={{
                  ...chartDefaults,
                  plugins: {
                    ...chartDefaults.plugins,
                    legend: { display: false }
                  }
                }}
              />
            </div>

            {/* Priority breakdown — doughnut */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h3 className="text-white font-medium mb-4">Priority Breakdown</h3>
              <Doughnut
                data={{
                  labels: ['Low', 'Medium', 'High'],
                  datasets: [{
                    data: [
                      analytics.priorityBreakdown.low,
                      analytics.priorityBreakdown.medium,
                      analytics.priorityBreakdown.high
                    ],
                    backgroundColor: ['#22c55e', '#f59e0b', '#ef4444'],
                    borderWidth: 0,
                  }]
                }}
                options={{
                  plugins: {
                    legend: { labels: { color: '#9ca3af' } }
                  },
                  cutout: '70%'
                }}
              />
            </div>
          </div>

          {/* Agent performance */}
          {analytics.agentPerformance.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
              <h3 className="text-white font-medium mb-4">Agent Performance</h3>
              <Bar
                data={{
                  labels: analytics.agentPerformance.map(a => a.name),
                  datasets: [
                    {
                      label: 'Total Assigned',
                      data: analytics.agentPerformance.map(a => a.total),
                      backgroundColor: '#3b82f6',
                      borderRadius: 6,
                    },
                    {
                      label: 'Delivered',
                      data: analytics.agentPerformance.map(a => a.delivered),
                      backgroundColor: '#22c55e',
                      borderRadius: 6,
                    }
                  ]
                }}
                options={chartDefaults}
              />
            </div>
          )}

          {/* Agent table */}
          {analytics.agentPerformance.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-800">
                <h3 className="text-white font-medium">Agent Leaderboard</h3>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 text-left">
                    <th className="px-5 py-3 font-medium">Agent</th>
                    <th className="px-5 py-3 font-medium">Assigned</th>
                    <th className="px-5 py-3 font-medium">Delivered</th>
                    <th className="px-5 py-3 font-medium">Success Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.agentPerformance
                    .sort((a, b) => b.successRate - a.successRate)
                    .map(agent => (
                      <tr key={agent.name} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                        <td className="px-5 py-3 text-white font-medium">{agent.name}</td>
                        <td className="px-5 py-3 text-gray-400">{agent.total}</td>
                        <td className="px-5 py-3 text-gray-400">{agent.delivered}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-800 rounded-full h-1.5">
                              <div
                                className="bg-green-500 h-1.5 rounded-full"
                                style={{ width: `${agent.successRate}%` }}
                              />
                            </div>
                            <span className="text-green-400 text-xs">{agent.successRate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {analytics.agentPerformance.length === 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
              <p className="text-gray-500">No agent data yet. Assign deliveries to agents to see performance.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}