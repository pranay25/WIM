require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const budgetHeadRoutes = require('./routes/budgetHeads');
const storeRateRoutes = require('./routes/storeRates');
const inventoryRoutes = require('./routes/inventory');
const dopRoutes = require('./routes/dop');
const estimateRoutes = require('./routes/estimates');
const wimRoutes = require('./routes/wim');
const indentRoutes = require('./routes/indents');
const srnRoutes = require('./routes/srn');
const sinRoutes = require('./routes/sin');
const atdRoutes = require('./routes/atd');
const assetRoutes = require('./routes/assets');
const calculatorRoutes = require('./routes/calculator');
const reportRoutes = require('./routes/reports');

const app = express();

// Comma-separated origins: e.g. http://localhost:3000,https://myapp.web.app,https://myapp.firebaseapp.com
const corsOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || corsOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/budget-heads', budgetHeadRoutes);
app.use('/api/store-rates', storeRateRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/dop', dopRoutes);
app.use('/api/estimates', estimateRoutes);
app.use('/api/wim', wimRoutes);
app.use('/api/indents', indentRoutes);
app.use('/api/srn', srnRoutes);
app.use('/api/sin', sinRoutes);
app.use('/api/atd', atdRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/calculator', calculatorRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Jhalawar WMS API is running', timestamp: new Date() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Jhalawar WMS Server running on port ${PORT}`);
});

module.exports = app;
