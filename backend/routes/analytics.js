const express = require('express');
const router = express.Router();
const Delivery = require('../models/Delivery');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const [deliveries, agentCount] = await Promise.all([
      Delivery.find().populate('assignedAgent', 'name'),
      User.countDocuments({ role: 'agent' })
    ]);

    // Basic counts
    const total = deliveries.length;
    const completed = deliveries.filter(d => d.status === 'delivered').length;
    const inProgress = deliveries.filter(d => d.status === 'in_progress').length;
    const pending = deliveries.filter(d => d.status === 'pending').length;

    // Avg delivery time (hours) for completed deliveries
    const completedWithTime = deliveries.filter(d => d.completedAt && d.createdAt);
    const avgDeliveryTime = completedWithTime.length > 0
      ? (completedWithTime.reduce((sum, d) => {
          return sum + (new Date(d.completedAt) - new Date(d.createdAt));
        }, 0) / completedWithTime.length / 3600000).toFixed(1)
      : 0;

    // Deliveries per day (last 7 days)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = deliveries.filter(d =>
        d.createdAt.toISOString().split('T')[0] === dateStr
      ).length;
      last7Days.push({ date: dateStr, count });
    }

    // Agent performance
    const agentMap = {};
    deliveries.forEach(d => {
      if (d.assignedAgent) {
        const name = d.assignedAgent.name;
        if (!agentMap[name]) agentMap[name] = { total: 0, delivered: 0 };
        agentMap[name].total++;
        if (d.status === 'delivered') agentMap[name].delivered++;
      }
    });
    const agentPerformance = Object.entries(agentMap).map(([name, data]) => ({
      name,
      total: data.total,
      delivered: data.delivered,
      successRate: data.total > 0
        ? ((data.delivered / data.total) * 100).toFixed(0)
        : 0
    }));

    // Priority breakdown
    const priorityBreakdown = {
      low: deliveries.filter(d => d.priority === 'low').length,
      medium: deliveries.filter(d => d.priority === 'medium').length,
      high: deliveries.filter(d => d.priority === 'high').length,
    };

    res.json({
      summary: { total, completed, inProgress, pending, avgDeliveryTime, agentCount },
      last7Days,
      agentPerformance,
      priorityBreakdown
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;