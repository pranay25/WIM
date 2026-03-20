const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const { generateSRNPDF } = require('../utils/pdfGenerator');

const prisma = new PrismaClient();

const SRN_INCLUDE = {
  receiver: { select: { id: true, first_name: true, last_name: true } },
  materials: { include: { material: true } },
};

async function generateSrnNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.storeReceiveNote.count();
  return `SRN-${year}-${String(count + 1).padStart(4, '0')}`;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const srns = await prisma.storeReceiveNote.findMany({
      include: SRN_INCLUDE,
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: srns });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const srn = await prisma.storeReceiveNote.findUnique({
      where: { id: parseInt(req.params.id) },
      include: SRN_INCLUDE,
    });
    if (!srn) return res.status(404).json({ success: false, message: 'SRN not found' });
    res.json({ success: true, data: srn });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('ACOS', 'ADMIN'), async (req, res) => {
  try {
    const { supplier_name, invoice_number, invoice_date, receive_date, remarks, materials } = req.body;

    if (!materials || materials.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one material is required' });
    }

    const srn_number = await generateSrnNumber();
    const parsedMats = materials.map(m => ({
      material_id: parseInt(m.material_id, 10),
      received_quantity: Number(m.received_quantity),
      unit_of_measurement: m.unit_of_measurement,
      rate: Number(m.rate),
      line_total: Number(m.received_quantity) * Number(m.rate),
    }));
    const totalAmount = parsedMats.reduce((sum, m) => sum + m.line_total, 0);

    const srn = await prisma.$transaction(async (tx) => {
      const newSrn = await tx.storeReceiveNote.create({
        data: {
          srn_number,
          receive_date: new Date(receive_date),
          supplier_name,
          invoice_number,
          invoice_date: new Date(invoice_date),
          received_by: req.user.id,
          total_amount: totalAmount,
          remarks,
          materials: {
            create: parsedMats,
          },
        },
      });

      // Update or create inventory
      for (const m of parsedMats) {
        const inv = await tx.storeInventory.findUnique({ where: { material_id: m.material_id } });
        if (inv) {
          await tx.storeInventory.update({
            where: { material_id: m.material_id },
            data: { received_quantity: Number(inv.received_quantity) + m.received_quantity },
          });
        } else {
          const mat = await tx.storeRateList.findUnique({ where: { id: m.material_id } });
          if (mat) {
            await tx.storeInventory.create({
              data: {
                material_id: m.material_id,
                material_code: mat.material_code,
                unit_of_measurement: mat.unit_of_measurement,
                opening_stock: 0,
                received_quantity: m.received_quantity,
                issued_quantity: 0,
              },
            });
          }
        }
      }

      return newSrn;
    });

    const fullSrn = await prisma.storeReceiveNote.findUnique({
      where: { id: srn.id },
      include: SRN_INCLUDE,
    });

    res.status(201).json({ success: true, message: `SRN ${srn_number} created and inventory updated`, data: fullSrn });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('ACOS'), async (req, res) => {
  try {
    const srn = await prisma.storeReceiveNote.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, message: 'SRN updated', data: srn });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const srn = await prisma.storeReceiveNote.findUnique({
      where: { id: parseInt(req.params.id) },
      include: SRN_INCLUDE,
    });
    if (!srn) return res.status(404).json({ success: false, message: 'SRN not found' });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=SRN_${srn.srn_number}.pdf`);
    doc.pipe(res);
    generateSRNPDF(doc, srn);
    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
