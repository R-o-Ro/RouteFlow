const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');
const { protect, restrictTo } = require('../middleware/auth');

// GET /api/settings/warehouse
router.get('/warehouse', protect, async (req, res) => {
  try {
    const setting = await Settings.findOne({ key: 'warehouse' });
    if (!setting) {
      // Return default if not set
      return res.json({
        lat: 26.9124,
        lng: 75.7873,
        name: 'Main Warehouse',
        address: 'Jaipur, Rajasthan'
      });
    }
    res.json(setting.value);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/settings/warehouse — admin only
router.patch('/warehouse', protect, restrictTo('admin'), async (req, res) => {
  try {
    const { lat, lng, name, address } = req.body;
    if (!lat || !lng) return res.status(400).json({ message: 'lat and lng are required' });

    const setting = await Settings.findOneAndUpdate(
      { key: 'warehouse' },
      { value: { lat: parseFloat(lat), lng: parseFloat(lng), name, address } },
      { new: true, upsert: true }
    );
    res.json(setting.value);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;