const express = require('express');
const router = express.Router();
const Delivery = require('../models/Delivery');
const { protect, restrictTo } = require('../middleware/auth');

// POST /api/deliveries — admin, manager
router.post('/', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const { address, coordinates, priority, deadline, notes } = req.body;
    if (!address) return res.status(400).json({ message: 'Address is required' });

    const delivery = await Delivery.create({
      address, coordinates, priority, deadline, notes
    });
    res.status(201).json(delivery);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/deliveries — all roles (agents see only their own)
router.get('/', protect, async (req, res) => {
  try {
    const filter = req.user.role === 'agent'
      ? { assignedAgent: req.user._id }
      : {};

    const deliveries = await Delivery.find(filter)
      .populate('assignedAgent', 'name email')
      .sort({ createdAt: -1 });

    res.json(deliveries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/deliveries/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const delivery = await Delivery.findById(req.params.id)
      .populate('assignedAgent', 'name email');
    if (!delivery) return res.status(404).json({ message: 'Delivery not found' });
    res.json(delivery);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/deliveries/:id — update status, priority, etc.
router.patch('/:id', protect, async (req, res) => {
  try {
    const delivery = await Delivery.findById(req.params.id);
    if (!delivery) return res.status(404).json({ message: 'Delivery not found' });

    // Agents can only update status of their own deliveries
    if (req.user.role === 'agent') {
      if (delivery.assignedAgent?.toString() !== req.user._id.toString())
        return res.status(403).json({ message: 'Not your delivery' });
      if (req.body.status) delivery.status = req.body.status;
      if (req.body.status === 'delivered') delivery.completedAt = new Date();
    } else {
      // Admin/manager can update everything
      const { address, coordinates, priority, status, deadline, notes, assignedAgent } = req.body;
      if (address) delivery.address = address;
      if (coordinates) delivery.coordinates = coordinates;
      if (priority) delivery.priority = priority;
      if (status) delivery.status = status;
      if (deadline !== undefined) delivery.deadline = deadline;
      if (notes !== undefined) delivery.notes = notes;
      if (assignedAgent !== undefined) delivery.assignedAgent = assignedAgent;
      if (status === 'delivered') delivery.completedAt = new Date();
    }

    await delivery.save();
    await delivery.populate('assignedAgent', 'name email');
    res.json(delivery);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/deliveries/:id — admin, manager only
router.delete('/:id', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const delivery = await Delivery.findByIdAndDelete(req.params.id);
    if (!delivery) return res.status(404).json({ message: 'Delivery not found' });
    res.json({ message: 'Delivery deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;