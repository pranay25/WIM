const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res) => {
  try {
    const where = req.user.designation === 'JE' ? { prepared_by: req.user.id } : {};
    const calcs = await prisma.estimateCalculator.findMany({
      where,
      include: { preparer: { select: { first_name: true, last_name: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: calcs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { estimate_reference_name, date, a_new_material_cost, dismantled_material_total, remarks } = req.body;

    const A = Number(a_new_material_cost);
    const B = A * 0.10;
    const C = A * 0.10;
    const dismantledTotal = Number(dismantled_material_total);
    const I = dismantledTotal * 0.10;
    const D = A + B + C + I;
    const F = D * 0.20;
    const G = D + F;

    const transformerCost = Number(req.body.transformer_cost || 0);
    const lineMaterialCost = Number(req.body.line_material_cost || 0);
    const transformerRebate = transformerCost * 0.50;
    const lineMaterialRebate = lineMaterialCost * 0.25;
    const totalRebate = transformerRebate + lineMaterialRebate;
    const netCost = G - totalRebate;

    const calc = await prisma.estimateCalculator.create({
      data: {
        estimate_reference_name,
        date: new Date(date),
        prepared_by: req.user.id,
        a_new_material_cost: A,
        b_labour_cost: B,
        c_civil_work: C,
        dismantled_material_total: dismantledTotal,
        i_dismantled_cost: I,
        d_total_cost: D,
        f_overhead_charges: F,
        g_total_estimate_cost: G,
        transformer_rebate: transformerRebate,
        line_material_rebate: lineMaterialRebate,
        total_rebate_to_consumer: totalRebate,
        net_estimate_cost: netCost,
        remarks,
      },
    });
    res.status(201).json({ success: true, message: 'Calculation saved', data: calc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const calc = await prisma.estimateCalculator.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, message: 'Calculation updated', data: calc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
