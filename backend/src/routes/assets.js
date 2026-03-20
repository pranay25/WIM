const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');

const prisma = new PrismaClient();

async function generateAssetNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.assetRegister.count();
  return `ASSET-${year}-${String(count + 1).padStart(4, '0')}`;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const assets = await prisma.assetRegister.findMany({
      include: { atd: true, budget_head: true },
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: assets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const asset_number = await generateAssetNumber();
    const body = { ...req.body };
    if (body.atd_id) body.atd_id = parseInt(body.atd_id, 10);
    if (body.srn_id) body.srn_id = parseInt(body.srn_id, 10);
    if (body.budget_head_id) body.budget_head_id = parseInt(body.budget_head_id, 10);
    if (body.asset_value) body.asset_value = Number(body.asset_value);
    if (body.date_of_capitalization) body.date_of_capitalization = new Date(body.date_of_capitalization);
    const asset = await prisma.assetRegister.create({
      data: { ...body, asset_number },
    });
    res.status(201).json({ success: true, message: 'Asset created', data: asset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.date_of_capitalization) body.date_of_capitalization = new Date(body.date_of_capitalization);
    if (body.asset_value) body.asset_value = Number(body.asset_value);
    const asset = await prisma.assetRegister.update({
      where: { id: parseInt(req.params.id) },
      data: body,
    });
    res.json({ success: true, message: 'Asset updated', data: asset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
