const express = require('express');
const router = express.Router();
const Delivery = require('../models/Delivery');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');

// POST /api/assign
router.post('/', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const { deliveryId, agentId } = req.body;
    if (!deliveryId || !agentId)
      return res.status(400).json({ message: 'deliveryId and agentId are required' });

    const agent = await User.findById(agentId);
    if (!agent || agent.role !== 'agent')
      return res.status(400).json({ message: 'Invalid agent' });

    const delivery = await Delivery.findByIdAndUpdate(
      deliveryId,
      { assignedAgent: agentId, status: 'in_progress' },
      { new: true }
    ).populate('assignedAgent', 'name email');

    if (!delivery) return res.status(404).json({ message: 'Delivery not found' });
    res.json(delivery);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;