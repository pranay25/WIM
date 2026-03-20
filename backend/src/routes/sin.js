const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const { notifications } = require('../utils/emailService');
const PDFDocument = require('pdfkit');
const { generateSINPDF } = require('../utils/pdfGenerator');

const prisma = new PrismaClient();

const SIN_INCLUDE = {
  wim: { include: { budget_head: true } },
  indent: true,
  issuer: { select: { id: true, first_name: true, last_name: true } },
  recipient: { select: { id: true, first_name: true, last_name: true } },
  materials: { include: { material: true } },
};

async function generateSinNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.storeIssueNote.count();
  return `SIN-${year}-${String(count + 1).padStart(4, '0')}`;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const { debit_status } = req.query;
    const where = debit_status ? { budget_debit_status: debit_status } : {};

    const sins = await prisma.storeIssueNote.findMany({
      where,
      include: SIN_INCLUDE,
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: sins });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const sin = await prisma.storeIssueNote.findUnique({
      where: { id: parseInt(req.params.id) },
      include: SIN_INCLUDE,
    });
    if (!sin) return res.status(404).json({ success: false, message: 'SIN not found' });
    res.json({ success: true, data: sin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('ACOS', 'ADMIN'), async (req, res) => {
  try {
    const { wim_id, indent_id, issue_date, issued_to, remarks, materials } = req.body;

    if (!materials || materials.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one material is required' });
    }

    const wimId = parseInt(wim_id, 10);
    const indentId = indent_id ? parseInt(indent_id, 10) : null;
    const issuedTo = parseInt(issued_to, 10);

    // Validate WIM and load its estimate materials
    const wim = await prisma.wimRegister.findUnique({
      where: { id: wimId },
      include: {
        budget_head: true,
        estimate: { include: { materials: true } },
      },
    });
    if (!wim) return res.status(404).json({ success: false, message: 'WIM not found' });
    if (!['Active', 'Partial'].includes(wim.wim_status)) {
      return res.status(400).json({ success: false, message: `WIM status is "${wim.wim_status}" — materials cannot be issued` });
    }

    // Build a map of estimate materials: material_id → estimate_quantity
    const estimateMaterialMap = {};
    wim.estimate.materials.forEach(m => {
      estimateMaterialMap[m.material_id] = Number(m.quantity);
    });

    // Get already-issued quantities for this WIM
    const existingSins = await prisma.storeIssueNote.findMany({
      where: { wim_id: wimId },
      include: { materials: true },
    });
    const alreadyIssuedMap = {};
    existingSins.forEach(sin => {
      sin.materials.forEach(m => {
        alreadyIssuedMap[m.material_id] = (alreadyIssuedMap[m.material_id] || 0) + Number(m.issued_quantity);
      });
    });

    // Validate each requested material
    const enrichedMaterials = [];
    for (const m of materials) {
      const matId = parseInt(m.material_id, 10);
      const issuedQty = Number(m.issued_quantity);

      // Verify this material is in the WIM's estimate
      if (!(matId in estimateMaterialMap)) {
        const mat = await prisma.storeRateList.findUnique({ where: { id: matId } });
        return res.status(400).json({
          success: false,
          message: `Material "${mat?.material_name || matId}" is not part of this WIM's estimate`,
        });
      }

      // Verify quantity does not exceed estimate remaining
      const estimateQty = estimateMaterialMap[matId];
      const alreadyIssued = alreadyIssuedMap[matId] || 0;
      const remaining = estimateQty - alreadyIssued;
      if (issuedQty > remaining) {
        const mat = await prisma.storeRateList.findUnique({ where: { id: matId } });
        return res.status(400).json({
          success: false,
          message: `Quantity for "${mat?.material_name}" exceeds remaining balance. Estimate: ${estimateQty}, Already issued: ${alreadyIssued}, Remaining: ${remaining}, Requested: ${issuedQty}`,
        });
      }

      // Check physical stock
      const inv = await prisma.storeInventory.findUnique({ where: { material_id: matId } });
      const currentStock = inv
        ? Number(inv.opening_stock) + Number(inv.received_quantity) - Number(inv.issued_quantity)
        : 0;
      if (currentStock < issuedQty) {
        const mat = await prisma.storeRateList.findUnique({ where: { id: matId } });
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${mat?.material_name}". In store: ${currentStock}, Requested: ${issuedQty}`,
        });
      }

      const currentRate = await prisma.currentStoreRate.findFirst({
        where: { material_id: matId },
        orderBy: { effective_from: 'desc' },
      });
      const rateAtIssue = currentRate ? Number(currentRate.current_rate) : Number(m.rate || 0);
      enrichedMaterials.push({
        material_id: matId,
        issued_quantity: issuedQty,
        unit_of_measurement: m.unit_of_measurement,
        rate_at_issue: rateAtIssue,
        amount: issuedQty * rateAtIssue,
      });
    }

    const totalIssueAmount = enrichedMaterials.reduce((sum, m) => sum + m.amount, 0);
    const sin_number = await generateSinNumber();

    const sin = await prisma.$transaction(async (tx) => {
      const newSin = await tx.storeIssueNote.create({
        data: {
          sin_number,
          wim_id: wimId,
          indent_id: indentId,
          issue_date: new Date(issue_date),
          issued_by: req.user.id,
          issued_to: issuedTo,
          total_issue_amount: totalIssueAmount,
          remarks,
          materials: { create: enrichedMaterials },
        },
      });

      // Update inventory
      for (const m of enrichedMaterials) {
        const inv = await tx.storeInventory.findUnique({ where: { material_id: m.material_id } });
        if (inv) {
          await tx.storeInventory.update({
            where: { material_id: m.material_id },
            data: { issued_quantity: Number(inv.issued_quantity) + m.issued_quantity },
          });
        }
      }

      // Update budget head final debit
      const budgetHead = await tx.budgetHead.findUnique({ where: { id: wim.budget_head_id } });
      if (budgetHead) {
        await tx.budgetHead.update({
          where: { id: wim.budget_head_id },
          data: { final_debit: Number(budgetHead.final_debit) + totalIssueAmount },
        });
      }

      if (indentId) {
        await tx.materialIndent.update({
          where: { id: indentId },
          data: { indent_status: 'Material_Issued' },
        });
      }

      // Compute new WIM status based on all issued quantities (including this new SIN)
      const updatedIssuedMap = { ...alreadyIssuedMap };
      enrichedMaterials.forEach(m => {
        updatedIssuedMap[m.material_id] = (updatedIssuedMap[m.material_id] || 0) + m.issued_quantity;
      });

      const estimateMats = wim.estimate.materials;
      const fullyIssuedCount = estimateMats.filter(m => {
        const issued = updatedIssuedMap[m.material_id] || 0;
        return issued >= Number(m.quantity);
      }).length;
      const anyIssued = estimateMats.some(m => (updatedIssuedMap[m.material_id] || 0) > 0);

      let newWimStatus;
      if (fullyIssuedCount === estimateMats.length) {
        newWimStatus = 'Closed';
      } else if (anyIssued) {
        newWimStatus = 'Partial';
      } else {
        newWimStatus = 'Active';
      }

      await tx.wimRegister.update({
        where: { id: wimId },
        data: { wim_status: newWimStatus },
      });

      return newSin;
    });

    // Notify AO
    const ao = await prisma.user.findFirst({ where: { designation: 'AO', is_active: true } });
    if (ao) await notifications.materialIssued({ ...sin, sin_number, total_issue_amount: totalIssueAmount }, ao);

    const fullSin = await prisma.storeIssueNote.findUnique({
      where: { id: sin.id },
      include: SIN_INCLUDE,
    });

    res.status(201).json({ success: true, message: `SIN ${sin_number} issued successfully`, data: fullSin });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const sin = await prisma.storeIssueNote.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, message: 'SIN updated', data: sin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/debit', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const sin = await prisma.storeIssueNote.update({
      where: { id: parseInt(req.params.id) },
      data: { budget_debit_status: 'Debited' },
    });
    res.json({ success: true, message: 'Budget debit processed', data: sin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const sin = await prisma.storeIssueNote.findUnique({
      where: { id: parseInt(req.params.id) },
      include: SIN_INCLUDE,
    });
    if (!sin) return res.status(404).json({ success: false, message: 'SIN not found' });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=SIN_${sin.sin_number}.pdf`);
    doc.pipe(res);
    generateSINPDF(doc, sin);
    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
