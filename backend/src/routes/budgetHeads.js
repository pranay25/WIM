const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');

const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  try {
    const { financial_year } = req.query;
    const where = financial_year ? { financial_year } : {};
    const heads = await prisma.budgetHead.findMany({ where, orderBy: { budget_head_code: 'asc' } });
    res.json({ success: true, data: heads });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const head = await prisma.budgetHead.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!head) return res.status(404).json({ success: false, message: 'Budget head not found' });
    res.json({ success: true, data: head });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('AO', 'SE', 'ADMIN'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.sanctioned_amount != null) body.sanctioned_amount = Number(body.sanctioned_amount);
    if (body.provisional_debit != null) body.provisional_debit = Number(body.provisional_debit);
    if (body.final_debit != null) body.final_debit = Number(body.final_debit);
    const head = await prisma.budgetHead.create({ data: body });
    res.status(201).json({ success: true, message: 'Budget head created', data: head });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Budget head code already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('AO', 'SE', 'ADMIN'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.sanctioned_amount != null) body.sanctioned_amount = Number(body.sanctioned_amount);
    if (body.provisional_debit != null) body.provisional_debit = Number(body.provisional_debit);
    if (body.final_debit != null) body.final_debit = Number(body.final_debit);
    const head = await prisma.budgetHead.update({
      where: { id: parseInt(req.params.id) },
      data: body,
    });
    res.json({ success: true, message: 'Budget head updated', data: head });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
