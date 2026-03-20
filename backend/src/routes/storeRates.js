const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');

const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  try {
    const { search, category } = req.query;
    const where = {};
    if (search) {
      // SQLite does not support mode: 'insensitive'; use contains only
      where.OR = [
        { material_name: { contains: search } },
        { material_code: { contains: search } },
      ];
    }
    if (category) where.material_category = category;

    const materials = await prisma.storeRateList.findMany({
      where,
      include: {
        current_rates: {
          orderBy: { effective_from: 'desc' },
          take: 1,
        },
        inventory: true,
      },
      orderBy: { material_code: 'asc' },
    });
    res.json({ success: true, data: materials });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const material = await prisma.storeRateList.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { current_rates: { orderBy: { effective_from: 'desc' }, take: 1 }, inventory: true },
    });
    if (!material) return res.status(404).json({ success: false, message: 'Material not found' });
    res.json({ success: true, data: material });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('ACOS', 'AO', 'ADMIN'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.effective_date) data.effective_date = new Date(data.effective_date);
    const material = await prisma.storeRateList.create({ data });
    await prisma.storeInventory.create({
      data: {
        material_id: material.id,
        material_code: material.material_code,
        unit_of_measurement: material.unit_of_measurement,
        opening_stock: 0,
      },
    });
    res.status(201).json({ success: true, message: 'Material created', data: material });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Material code already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('ACOS', 'AO', 'ADMIN'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.effective_date) data.effective_date = new Date(data.effective_date);
    const material = await prisma.storeRateList.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    res.json({ success: true, message: 'Material updated', data: material });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Current store rates
router.get('/:id/current-rate', authenticate, async (req, res) => {
  try {
    const rate = await prisma.currentStoreRate.findFirst({
      where: { material_id: parseInt(req.params.id) },
      orderBy: { effective_from: 'desc' },
    });
    res.json({ success: true, data: rate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/current-rates', authenticate, authorize('ACOS', 'AO', 'ADMIN'), async (req, res) => {
  try {
    const rate = await prisma.currentStoreRate.create({ data: req.body });
    res.status(201).json({ success: true, message: 'Rate updated', data: rate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
