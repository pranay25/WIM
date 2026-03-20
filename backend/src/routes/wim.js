const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const { notifications } = require('../utils/emailService');
const PDFDocument = require('pdfkit');
const { generateWIMPDF } = require('../utils/pdfGenerator');

const prisma = new PrismaClient();

const WIM_INCLUDE = {
  estimate: { include: { preparer: true, budget_head: true } },
  budget_head: true,
  sanctioner: { select: { id: true, first_name: true, last_name: true, designation: true } },
  indents: true,
};

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, sub_division, financial_year } = req.query;
    const where = {};
    // Support comma-separated status values e.g. ?status=Active,Partial
    if (status) {
      const statuses = status.split(',').map(s => s.trim());
      where.wim_status = statuses.length > 1 ? { in: statuses } : statuses[0];
    }
    if (sub_division) where.sub_division_code = sub_division;
    if (financial_year) where.financial_year = financial_year;

    const wims = await prisma.wimRegister.findMany({
      where,
      include: WIM_INCLUDE,
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: wims });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const wim = await prisma.wimRegister.findUnique({
      where: { id: parseInt(req.params.id) },
      include: WIM_INCLUDE,
    });
    if (!wim) return res.status(404).json({ success: false, message: 'WIM not found' });
    res.json({ success: true, data: wim });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const { estimate_id, sub_division_code, date_of_sanction, remarks } = req.body;
    const estimateId = parseInt(estimate_id, 10);

    const estimate = await prisma.estimate.findUnique({
      where: { id: estimateId },
      include: { budget_head: true, ao_cleared_budget_head: true, preparer: true },
    });

    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });
    if (estimate.approval_status !== 'Sanctioned') {
      return res.status(400).json({ success: false, message: 'Estimate must be sanctioned before WIM can be generated' });
    }

    const financial_year = `${new Date().getFullYear()}-${String(new Date().getFullYear() + 1).slice(-2)}`;
    const finalBudgetHeadId = estimate.ao_cleared_budget_head_id || estimate.budget_head_id;
    const budgetHeadForWim = estimate.ao_cleared_budget_head || estimate.budget_head;
    const budgetCodeForWim = estimate.work_type === 'Deposit_Work' ? 'DW' : budgetHeadForWim.budget_head_code;

    const existingCount = await prisma.wimRegister.count({
      where: {
        budget_head_id: finalBudgetHeadId,
        sub_division_code,
        financial_year,
      },
    });

    const serialNumber = existingCount + 1;
    const fullWimNumber = `${financial_year}/${budgetCodeForWim}/${sub_division_code}/${String(serialNumber).padStart(3, '0')}`;

    // Find sanctioning authority from approval remarks
    const sanctionRemark = await prisma.approvalRemark.findFirst({
      where: { estimate_id: estimateId, action_taken: 'Sanctioned' },
      include: { authority: true },
      orderBy: { created_at: 'desc' },
    });
    const sanctionedBy = sanctionRemark?.approving_authority || req.user.id;

    const sanctionDate = estimate.sanction_date ? new Date(estimate.sanction_date) : new Date(date_of_sanction);

    const wim = await prisma.$transaction(async (tx) => {
      const newWim = await tx.wimRegister.create({
        data: {
          wim_number: serialNumber,
          full_wim_number: fullWimNumber,
          estimate_id: estimateId,
          work_name: estimate.work_name,
          sanctioned_amount: estimate.grand_total,
          budget_head_id: finalBudgetHeadId,
          sub_division_code,
          financial_year,
          wim_serial_number: serialNumber,
          date_of_sanction: sanctionDate,
          sanction_number: estimate.sanction_number || null,
          sanction_attachment: estimate.sanction_attachment || null,
          sanctioned_by: sanctionedBy,
          remarks,
        },
      });

      // Provisional budget debit on final budget head
      const budgetHead = await tx.budgetHead.findUnique({ where: { id: finalBudgetHeadId } });
      if (budgetHead) {
        await tx.budgetHead.update({
          where: { id: finalBudgetHeadId },
          data: {
            provisional_debit: Number(budgetHead.provisional_debit) + Number(estimate.grand_total),
          },
        });
      }

      return newWim;
    });

    // Broadcast notifications
    const allUsers = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true, first_name: true, last_name: true, email: true, designation: true },
    });
    await notifications.workSanctioned(estimate, { ...wim, full_wim_number: fullWimNumber }, allUsers);

    const fullWim = await prisma.wimRegister.findUnique({
      where: { id: wim.id },
      include: WIM_INCLUDE,
    });

    res.status(201).json({ success: true, message: `WIM ${fullWimNumber} generated successfully`, data: fullWim });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('AO', 'SE', 'ADMIN'), async (req, res) => {
  try {
    const wim = await prisma.wimRegister.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, message: 'WIM updated', data: wim });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const wim = await prisma.wimRegister.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { ...WIM_INCLUDE, budget_head: true, sanctioner: true },
    });
    if (!wim) return res.status(404).json({ success: false, message: 'WIM not found' });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=WIM_${wim.full_wim_number.replace(/\//g, '_')}.pdf`);
    doc.pipe(res);
    generateWIMPDF(doc, wim);
    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Returns estimate materials for a WIM with already-issued quantities and remaining balance
router.get('/:id/estimate-materials', authenticate, async (req, res) => {
  try {
    const wim = await prisma.wimRegister.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        estimate: {
          include: {
            materials: {
              include: {
                material: {
                  include: {
                    inventory: true,
                    current_rates: { orderBy: { effective_from: 'desc' }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!wim) return res.status(404).json({ success: false, message: 'WIM not found' });

    // Sum all issued quantities for this WIM from every SIN
    const sins = await prisma.storeIssueNote.findMany({
      where: { wim_id: wim.id },
      include: { materials: true },
    });
    const issuedMap = {};
    sins.forEach(sin => {
      sin.materials.forEach(m => {
        issuedMap[m.material_id] = (issuedMap[m.material_id] || 0) + Number(m.issued_quantity);
      });
    });

    const materials = wim.estimate.materials.map(m => {
      const alreadyIssued = issuedMap[m.material_id] || 0;
      const estimateQty = Number(m.quantity);
      const inv = m.material.inventory;
      const currentStock = inv
        ? Number(inv.opening_stock) + Number(inv.received_quantity) - Number(inv.issued_quantity)
        : 0;
      return {
        material_id: m.material_id,
        material_name: m.material.material_name,
        material_code: m.material.material_code,
        unit_of_measurement: m.unit_of_measurement,
        estimate_quantity: estimateQty,
        already_issued: alreadyIssued,
        remaining_quantity: Math.max(0, estimateQty - alreadyIssued),
        rate: Number(m.material.current_rates?.[0]?.current_rate ?? m.issue_rate),
        current_stock: currentStock,
      };
    });

    res.json({ success: true, data: materials, wim });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id/validate', authenticate, async (req, res) => {
  try {
    const wim = await prisma.wimRegister.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { budget_head: true },
    });
    if (!wim) return res.status(404).json({ success: false, message: 'WIM not found', valid: false });
    if (wim.wim_status !== 'Active') return res.status(400).json({ success: false, message: 'WIM is not active', valid: false });
    res.json({ success: true, valid: true, data: wim });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
