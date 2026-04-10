const express = require('express');
const router = express.Router();
const Delivery = require('../models/Delivery');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');

// Jaipur area coordinates for random generation
const JAIPUR_BOUNDS = {
  latMin: 26.7, latMax: 27.1,
  lngMin: 75.6, lngMax: 76.0
};

const SAMPLE_ADDRESSES = [
  'Hawa Mahal, Jaipur', 'Jaipur Railway Station', 'Ajmer Road, Jaipur',
  'Malviya Nagar, Jaipur', 'Vaishali Nagar, Jaipur', 'Civil Lines, Jaipur',
  'Mansarovar, Jaipur', 'Tonk Road, Jaipur', 'Sindhi Camp, Jaipur',
  'MI Road, Jaipur', 'Bani Park, Jaipur', 'Shyam Nagar, Jaipur',
  'Jagatpura, Jaipur', 'Pratap Nagar, Jaipur', 'Sanganer, Jaipur',
  'Sitapura, Jaipur', 'Murlipura, Jaipur', 'Vidhyadhar Nagar, Jaipur',
  'Sikar Road, Jaipur', 'Delhi Road, Jaipur'
];

const PRIORITIES = ['low', 'medium', 'high'];

const randomBetween = (min, max) => Math.random() * (max - min) + min;
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

// POST /api/simulation/generate
router.post('/generate', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const { count = 10 } = req.body;

    if (count < 1 || count > 50)
      return res.status(400).json({ message: 'Count must be between 1 and 50' });

    // Get agents to assign to
    const agents = await User.find({ role: 'agent' });

    const deliveries = [];
    for (let i = 0; i < count; i++) {
      const lat = randomBetween(JAIPUR_BOUNDS.latMin, JAIPUR_BOUNDS.latMax);
      const lng = randomBetween(JAIPUR_BOUNDS.lngMin, JAIPUR_BOUNDS.lngMax);
      const priority = randomItem(PRIORITIES);
      const address = SAMPLE_ADDRESSES[i % SAMPLE_ADDRESSES.length];
      const assignedAgent = agents.length > 0
        ? agents[Math.floor(Math.random() * agents.length)]._id
        : null;

      deliveries.push({
        address: `${address} (Sim #${i + 1})`,
        coordinates: { lat: parseFloat(lat.toFixed(4)), lng: parseFloat(lng.toFixed(4)) },
        priority,
        status: 'pending',
        assignedAgent,
        notes: 'Simulated delivery'
      });
    }

    const created = await Delivery.insertMany(deliveries);
    res.status(201).json({
      message: `${created.length} simulated deliveries created`,
      count: created.length
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/simulation/clear
router.delete('/clear', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const result = await Delivery.deleteMany({ notes: 'Simulated delivery' });
    res.json({ message: `${result.deletedCount} simulated deliveries cleared` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;