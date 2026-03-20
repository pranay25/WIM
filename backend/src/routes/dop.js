const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');

const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  try {
    const dop = await prisma.delegationOfPower.findMany({ orderBy: { minimum_amount: 'asc' } });
    res.json({ success: true, data: dop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('SE', 'ADMIN'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.minimum_amount != null) body.minimum_amount = Number(body.minimum_amount);
    if (body.maximum_amount != null) body.maximum_amount = Number(body.maximum_amount);
    const dop = await prisma.delegationOfPower.create({ data: body });
    res.status(201).json({ success: true, message: 'DOP created', data: dop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('SE', 'ADMIN'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.minimum_amount != null) body.minimum_amount = Number(body.minimum_amount);
    if (body.maximum_amount != null) body.maximum_amount = Number(body.maximum_amount);
    const dop = await prisma.delegationOfPower.update({
      where: { id: parseInt(req.params.id) },
      data: body,
    });
    res.json({ success: true, message: 'DOP updated', data: dop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', authenticate, authorize('SE', 'ADMIN'), async (req, res) => {
  try {
    await prisma.delegationOfPower.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true, message: 'DOP entry deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
