const express = require('express');
const router = express.Router();
const Delivery = require('../models/Delivery');
const { protect, restrictTo } = require('../middleware/auth');

// Priority weight: lower number = visited earlier in the greedy pass
const PRIORITY_WEIGHT = { high: 0, medium: 1, low: 2 };

// How much (in km) to penalise skipping a high-priority stop.
// A penalty of 5 means the optimizer will accept up to 5 extra km
// of travel distance to keep a high-priority stop earlier in the route.
const PRIORITY_PENALTY = { high: 5, medium: 2, low: 0 };

// Haversine distance between two coordinates in km
const haversineDistance = (coord1, coord2) => {
  const R = 6371;
  const dLat = (coord2.lat - coord1.lat) * Math.PI / 180;
  const dLng = (coord2.lng - coord1.lng) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(coord1.lat * Math.PI / 180) *
    Math.cos(coord2.lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Total route distance including start from warehouse
const routeDistance = (start, deliveries) => {
  let total = 0;
  let current = start;
  for (const d of deliveries) {
    total += haversineDistance(current, d.coordinates);
    current = d.coordinates;
  }
  return total;
};

// Step 1: Priority-aware Nearest Neighbor
// Picks the next stop by minimising (distance - priority_penalty).
// High-priority stops have a negative penalty applied, making them
// appear "closer" to the current position than they physically are,
// so the greedy pass naturally pulls them forward in the route.
const nearestNeighbor = (start, deliveries) => {
  const unvisited = [...deliveries];
  const route = [];
  let current = start;

  while (unvisited.length > 0) {
    let bestIdx = 0;
    let bestScore = Infinity;

    unvisited.forEach((d, i) => {
      const dist = haversineDistance(current, d.coordinates);
      const penalty = PRIORITY_PENALTY[d.priority] ?? 0;
      const score = dist - penalty; // lower score = preferred
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    });

    const next = unvisited.splice(bestIdx, 1)[0];
    route.push(next);
    current = next.coordinates;
  }

  return route;
};

// Step 2: Priority-aware 2-Opt
// Only accepts a segment reversal if it both shortens the route AND
// does not push a high-priority stop further back than a low-priority
// one that already sits ahead of it.
const priorityViolations = (route) => {
  let violations = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const wi = PRIORITY_WEIGHT[route[i].priority] ?? 1;
    const wj = PRIORITY_WEIGHT[route[i + 1].priority] ?? 1;
    // Penalise every adjacent pair where a lower-priority stop precedes a higher one
    if (wi > wj) violations += (wi - wj);
  }
  return violations;
};

const twoOpt = (start, route) => {
  let best = [...route];
  let improved = true;
  let passes = 0;

  while (improved && passes < 100) {
    improved = false;
    passes++;

    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        const newRoute = [
          ...best.slice(0, i),
          ...best.slice(i, j + 1).reverse(),
          ...best.slice(j + 1)
        ];

        const distImproved = routeDistance(start, newRoute) < routeDistance(start, best);
        const noNewPriorityViolations = priorityViolations(newRoute) <= priorityViolations(best);

        if (distImproved && noNewPriorityViolations) {
          best = newRoute;
          improved = true;
        }
      }
    }
  }

  return { route: best, passes };
};

// POST /api/optimize-route
router.post('/', protect, restrictTo('admin', 'manager'), async (req, res) => {
  try {
    const { agentId, warehouseLocation } = req.body;

    if (!warehouseLocation?.lat || !warehouseLocation?.lng)
      return res.status(400).json({ message: 'warehouseLocation with lat/lng is required' });

    const filter = {
      status: { $in: ['pending', 'in_progress'] },
      'coordinates.lat': { $exists: true },
      'coordinates.lng': { $exists: true }
    };
    if (agentId) filter.assignedAgent = agentId;

    const deliveries = await Delivery.find(filter).populate('assignedAgent', 'name email');

    if (deliveries.length === 0)
      return res.status(400).json({ message: 'No deliveries with coordinates found' });

    // Sort by priority before passing to NN so the greedy pass starts
    // from the highest-priority cluster when scores are tied
    const prioritySorted = [...deliveries].sort(
      (a, b) => (PRIORITY_WEIGHT[a.priority] ?? 1) - (PRIORITY_WEIGHT[b.priority] ?? 1)
    );

    // Original unoptimized distance (using DB order as baseline)
    const originalDistance = routeDistance(warehouseLocation, deliveries);

    // Step 1: Priority-aware Nearest Neighbor
    const nnRoute = nearestNeighbor(warehouseLocation, prioritySorted);
    const nnDistance = routeDistance(warehouseLocation, nnRoute);

    // Step 2: Priority-aware 2-Opt improvement
    const { route: optimizedRoute, passes } = twoOpt(warehouseLocation, nnRoute);
    const optimizedDistance = routeDistance(warehouseLocation, optimizedRoute);

    // Build polyline points for map
    const routePoints = [
      [warehouseLocation.lat, warehouseLocation.lng],
      ...optimizedRoute.map(d => [d.coordinates.lat, d.coordinates.lng])
    ];

    const distanceSaved = originalDistance - optimizedDistance;
    const efficiencyGain = originalDistance > 0
      ? ((distanceSaved / originalDistance) * 100).toFixed(1)
      : 0;

    const nnImprovement = nnDistance > 0
      ? (((nnDistance - optimizedDistance) / nnDistance) * 100).toFixed(1)
      : 0;

    // Count how many high-priority stops land in the first half of the route
    const half = Math.ceil(optimizedRoute.length / 2);
    const highInFirstHalf = optimizedRoute
      .slice(0, half)
      .filter(d => d.priority === 'high').length;
    const totalHigh = optimizedRoute.filter(d => d.priority === 'high').length;

    res.json({
      optimizedRoute,
      routePoints,
      stats: {
        totalDeliveries: optimizedRoute.length,
        originalDistance: originalDistance.toFixed(2),
        nnDistance: nnDistance.toFixed(2),
        optimizedDistance: optimizedDistance.toFixed(2),
        distanceSaved: distanceSaved.toFixed(2),
        efficiencyGain,
        nnImprovement,
        twoOptPasses: passes,
        priorityStats: {
          highPriorityCount: totalHigh,
          highInFirstHalf,
          priorityComplianceRate: totalHigh > 0
            ? ((highInFirstHalf / totalHigh) * 100).toFixed(1)
            : '100.0'
        }
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;