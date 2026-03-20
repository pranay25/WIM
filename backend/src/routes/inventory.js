const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');

const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  try {
    const inventory = await prisma.storeInventory.findMany({
      include: {
        material: {
          include: {
            current_rates: { orderBy: { effective_from: 'desc' }, take: 1 },
          },
        },
      },
      orderBy: { material: { material_code: 'asc' } },
    });
    res.json({ success: true, data: inventory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('ACOS'), async (req, res) => {
  try {
    const inv = await prisma.storeInventory.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, message: 'Inventory updated', data: inv });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
