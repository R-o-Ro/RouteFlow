require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

connectDB();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/deliveries', require('./routes/deliveries')); // add
app.use('/api/assign', require('./routes/assign'));          // add
app.use('/api/optimize-route', require('./routes/optimize'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/simulation', require('./routes/simulation'));
app.use('/api/settings', require('./routes/settings'));

// Health check
app.get('/', (req, res) => res.json({ status: 'SDMS API running' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));