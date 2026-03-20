const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const { notifications } = require('../utils/emailService');
const PDFDocument = require('pdfkit');
const { generateEstimatePDF } = require('../utils/pdfGenerator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();

const uploadsDir = path.join(__dirname, '../../uploads/sld');
const sanctionDir = path.join(__dirname, '../../uploads/sanction');
[uploadsDir, sanctionDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'SLD-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const sanctionStorage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, sanctionDir); },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'SANCTION-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|dwg|dxf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'application/pdf' || file.mimetype === 'application/acad' || file.mimetype === 'application/x-acad';
    if (extname || mimetype) return cb(null, true);
    cb(new Error('Only image files (JPG, PNG) and technical drawings (PDF, DWG, DXF) are allowed'));
  }
});

const sanctionUpload = multer({
  storage: sanctionStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (/\.(pdf|jpg|jpeg|png)$/.test(ext) || file.mimetype === 'application/pdf' || file.mimetype?.startsWith('image/')) return cb(null, true);
    cb(new Error('Only PDF and image files (JPG, PNG) are allowed for sanction attachment'));
  }
});

const ESTIMATE_INCLUDE = {
  budget_head: true,
  ao_cleared_budget_head: true,
  preparer: { select: { id: true, first_name: true, last_name: true, designation: true, email: true } },
  materials: { include: { material: true } },
  dismantled_materials: { include: { material: true } },
  approval_remarks: {
    include: { authority: { select: { id: true, first_name: true, last_name: true, designation: true } } },
    orderBy: { created_at: 'asc' },
  },
};

async function generateEstimateNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.estimate.count();
  return `EST-${year}-${String(count + 1).padStart(4, '0')}`;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, sub_division, financial_year } = req.query;
    let where = {};

    if (status) where.approval_status = status;
    if (sub_division) where.sub_division = sub_division;
    if (req.user.designation === 'JE') {
      where.prepared_by = req.user.id;
    }

    const estimates = await prisma.estimate.findMany({
      where,
      include: ESTIMATE_INCLUDE,
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: estimates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const estimate = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: ESTIMATE_INCLUDE,
    });
    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });
    res.json({ success: true, data: estimate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('JE', 'AE', 'ADMIN'), upload.single('sld_file'), async (req, res) => {
  try {
    const { materials, dismantled_materials, ...estimateData } = req.body;

    if (typeof materials === 'string') {
      try {
        req.body.materials = JSON.parse(materials);
      } catch {}
    }
    if (typeof dismantled_materials === 'string') {
      try {
        req.body.dismantled_materials = JSON.parse(dismantled_materials);
      } catch {}
    }

    const materialsArray = req.body.materials || [];
    const dismantledArray = req.body.dismantled_materials || [];

    if (!materialsArray || materialsArray.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one material is required' });
    }

    const estimate_number = await generateEstimateNumber();
    const grandTotal = materialsArray.reduce((sum, m) => sum + (m.quantity * m.issue_rate), 0);

    const data = {
      ...estimateData,
      budget_head_id: parseInt(estimateData.budget_head_id, 10),
      date_of_preparation: estimateData.date_of_preparation ? new Date(estimateData.date_of_preparation) : new Date(),
      estimate_number,
      prepared_by: req.user.id,
      grand_total: grandTotal,
      estimated_amount: grandTotal,
      sld_enclosed: estimateData.sld_enclosed === 'true' || estimateData.sld_enclosed === true,
      sld_attachment: req.file ? `/uploads/sld/${req.file.filename}` : null,
      materials: {
        create: materialsArray.map(m => ({
          material_id: parseInt(m.material_id, 10),
          quantity: Number(m.quantity),
          unit_of_measurement: m.unit_of_measurement,
          issue_rate: Number(m.issue_rate),
          line_total: Number(m.quantity) * Number(m.issue_rate),
        })),
      },
      dismantled_materials: dismantledArray?.length > 0 ? {
        create: dismantledArray.map(m => ({
          material_id: parseInt(m.material_id, 10),
          quantity: Number(m.quantity),
          unit_of_measurement: m.unit_of_measurement,
          rate: Number(m.rate),
          line_total: Number(m.quantity) * Number(m.rate),
          material_type: m.material_type,
          rebate_percentage: m.material_type === 'Transformer' ? 50 : 25,
          rebate_amount: Number(m.quantity) * Number(m.rate) * (m.material_type === 'Transformer' ? 0.50 : 0.25),
        })),
      } : undefined,
    };

    const estimate = await prisma.estimate.create({
      data,
      include: ESTIMATE_INCLUDE,
    });

    res.status(201).json({ success: true, message: 'Estimate created successfully', data: estimate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, upload.single('sld_file'), async (req, res) => {
  try {
    const existing = await prisma.estimate.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!existing) return res.status(404).json({ success: false, message: 'Estimate not found' });
    if (existing.approval_status !== 'Draft' && req.user.designation === 'JE' && req.user.designation !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Cannot edit submitted estimate' });
    }

    const { materials, dismantled_materials, ...estimateData } = req.body;

    if (typeof materials === 'string') {
      try {
        req.body.materials = JSON.parse(materials);
      } catch {}
    }
    if (typeof dismantled_materials === 'string') {
      try {
        req.body.dismantled_materials = JSON.parse(dismantled_materials);
      } catch {}
    }

    const materialsArray = req.body.materials;
    const dismantledArray = req.body.dismantled_materials;

    const grandTotal = materialsArray ? materialsArray.reduce((sum, m) => sum + (m.quantity * m.issue_rate), 0) : existing.grand_total;

    const updateData = {
      ...estimateData,
      grand_total: grandTotal,
      estimated_amount: grandTotal,
    };
    if (estimateData.budget_head_id != null) updateData.budget_head_id = parseInt(estimateData.budget_head_id, 10);
    if (estimateData.date_of_preparation) updateData.date_of_preparation = new Date(estimateData.date_of_preparation);
    if (estimateData.sld_enclosed !== undefined) updateData.sld_enclosed = estimateData.sld_enclosed === 'true' || estimateData.sld_enclosed === true;
    if (req.file) {
      updateData.sld_attachment = `/uploads/sld/${req.file.filename}`;
    }
    if (materialsArray) {
      updateData.materials = {
        create: materialsArray.map(m => ({
          material_id: parseInt(m.material_id, 10),
          quantity: Number(m.quantity),
          unit_of_measurement: m.unit_of_measurement,
          issue_rate: Number(m.issue_rate),
          line_total: Number(m.quantity) * Number(m.issue_rate),
        })),
      };
    }
    if (dismantledArray?.length > 0) {
      updateData.dismantled_materials = {
        create: dismantledArray.map(m => ({
          material_id: parseInt(m.material_id, 10),
          quantity: Number(m.quantity),
          unit_of_measurement: m.unit_of_measurement,
          rate: Number(m.rate),
          line_total: Number(m.quantity) * Number(m.rate),
          material_type: m.material_type,
          rebate_percentage: m.material_type === 'Transformer' ? 50 : 25,
          rebate_amount: Number(m.quantity) * Number(m.rate) * (m.material_type === 'Transformer' ? 0.50 : 0.25),
        })),
      };
    }

    const estimate = await prisma.$transaction(async (tx) => {
      if (materialsArray) {
        await tx.estimateMaterial.deleteMany({ where: { estimate_id: parseInt(req.params.id) } });
        await tx.estimateDismantledMaterial.deleteMany({ where: { estimate_id: parseInt(req.params.id) } });
      }

      return tx.estimate.update({
        where: { id: parseInt(req.params.id) },
        data: updateData,
        include: ESTIMATE_INCLUDE,
      });
    });

    res.json({ success: true, message: 'Estimate updated', data: estimate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/submit', authenticate, authorize('JE', 'ADMIN'), async (req, res) => {
  try {
    const estimate = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { preparer: true },
    });
    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });
    if (estimate.approval_status !== 'Draft') {
      return res.status(400).json({ success: false, message: 'Only Draft estimates can be submitted' });
    }

    const updated = await prisma.estimate.update({
      where: { id: parseInt(req.params.id) },
      data: { approval_status: 'Submitted_to_AE' },
    });

    if (estimate.preparer.reporting_to) {
      const ae = await prisma.user.findUnique({ where: { id: estimate.preparer.reporting_to } });
      if (ae) await notifications.estimateSubmitted(estimate, ae);
    }

    res.json({ success: true, message: 'Estimate submitted to AE for review', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/approve', authenticate, async (req, res) => {
  try {
    const { remarks, action } = req.body;
    // Valid actions: Sanction | Forward_to_EE | Forward_to_SE | Reject

    const estimate = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { preparer: true },
    });
    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });

    // Check that the estimate is pending this user's review (Sanction is via separate /sanction route)
    const pendingForRole = {
      AE: ['Submitted_to_AE'],
      EE: ['Submitted_to_EE'],
      SE: ['Submitted_to_SE'],
      AO: ['Submitted_to_AO'],
      ADMIN: ['Submitted_to_AE', 'Submitted_to_EE', 'Submitted_to_SE', 'Submitted_to_AO'],
    };
    const validStatuses = pendingForRole[req.user.designation];
    if (validStatuses && !validStatuses.includes(estimate.approval_status)) {
      return res.status(403).json({ success: false, message: 'This estimate is not pending your review' });
    }

    let newStatus;

    if (action === 'Forward_to_EE') {
      if (!['AE', 'ADMIN'].includes(req.user.designation)) {
        return res.status(403).json({ success: false, message: 'Only AE can forward to EE' });
      }
      newStatus = 'Submitted_to_EE';
    } else if (action === 'Forward_to_SE') {
      newStatus = 'Submitted_to_SE';
    } else if (action === 'Forward_to_AO') {
      if (!['AE', 'EE', 'SE', 'ADMIN'].includes(req.user.designation)) {
        return res.status(403).json({ success: false, message: 'Only AE, EE or SE can forward to AO' });
      }
      newStatus = 'Submitted_to_AO';
    } else if (action === 'Reject') {
      newStatus = 'Rejected';
    } else if (action === 'Sanction') {
      return res.status(400).json({ success: false, message: 'Use the Sanction action with sanction number, date and attachment (Terms & Conditions file)' });
    } else {
      return res.status(400).json({ success: false, message: `Invalid action: ${action}` });
    }

    await prisma.$transaction([
      prisma.estimate.update({ where: { id: parseInt(req.params.id) }, data: { approval_status: newStatus } }),
      prisma.approvalRemark.create({
        data: {
          estimate_id: parseInt(req.params.id),
          approving_authority: req.user.id,
          designation: req.user.designation,
          action_date: new Date(),
          action_taken: action,
          remarks: remarks || '',
        },
      }),
    ]);

    // Notifications
    if (newStatus === 'Submitted_to_EE') {
      const ee = await prisma.user.findFirst({ where: { designation: 'EE', is_active: true } });
      if (ee) await notifications.estimateApprovedByAE(estimate, ee);
    } else if (newStatus === 'Submitted_to_SE') {
      const se = await prisma.user.findFirst({ where: { designation: 'SE', is_active: true } });
      if (se) await notifications.estimateApprovedByEE(estimate, se);
    } else if (newStatus === 'Submitted_to_AO') {
      const ao = await prisma.user.findFirst({ where: { designation: 'AO', is_active: true } });
      if (ao) await notifications.estimateApprovedByAE(estimate, ao); // reuse or add estimateForwardedToAO
    }

    res.json({ success: true, message: `Estimate ${newStatus.replace(/_/g, ' ')}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/ao-clear', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const { budget_head_id: newBudgetHeadId, remarks } = req.body;
    const estimate = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { budget_head: true },
    });
    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });
    if (estimate.approval_status !== 'Submitted_to_AO') {
      return res.status(400).json({ success: false, message: 'Only estimates forwarded to AO can be cleared' });
    }
    const finalBudgetHeadId = newBudgetHeadId ? parseInt(newBudgetHeadId, 10) : estimate.budget_head_id;
    await prisma.$transaction([
      prisma.estimate.update({
        where: { id: parseInt(req.params.id) },
        data: { ao_cleared_budget_head_id: finalBudgetHeadId, approval_status: 'Cleared_by_AO' },
      }),
      prisma.approvalRemark.create({
        data: {
          estimate_id: parseInt(req.params.id),
          approving_authority: req.user.id,
          designation: req.user.designation,
          action_date: new Date(),
          action_taken: 'Cleared_by_AO',
          remarks: remarks || `Budget head confirmed${newBudgetHeadId ? ' (changed by AO)' : ''}`,
        },
      }),
    ]);
    const updated = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: ESTIMATE_INCLUDE,
    });
    
    // Notify sanctioning authority (EE or SE based on amount)
    const sanctioningAuthority = await prisma.user.findFirst({
      where: {
        designation: estimate.grand_total >= 500000 ? 'SE' : 'EE',
        is_active: true,
      },
    });
    if (sanctioningAuthority) {
      await notifications.estimateApprovedByEE(updated, sanctioningAuthority); // Notify that estimate is ready for sanction
    }
    
    res.json({ success: true, message: 'Estimate cleared by AO. Sanctioning authority may now sanction with number, date and attachment.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/sanction', authenticate, authorize('AE', 'EE', 'SE', 'ADMIN'), sanctionUpload.single('sanction_file'), async (req, res) => {
  try {
    const { sanction_number, sanction_date, remarks } = req.body;
    const estimate = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { preparer: true },
    });
    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });
    if (estimate.approval_status !== 'Cleared_by_AO') {
      return res.status(400).json({ success: false, message: 'Estimate must be cleared by AO before sanction. Forward to AO first.' });
    }
    if (!sanction_number || !sanction_date) {
      return res.status(400).json({ success: false, message: 'Sanction number and sanction date are required' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Sanction attachment (Terms & Conditions file - PDF or image) is required' });
    }
    if (!['SE', 'ADMIN'].includes(req.user.designation)) {
      const dop = await prisma.delegationOfPower.findFirst({
        where: {
          designation: req.user.designation,
          minimum_amount: { lte: Number(estimate.grand_total) },
          maximum_amount: { gte: Number(estimate.grand_total) },
        },
      });
      if (!dop) {
        return res.status(403).json({
          success: false,
          message: `You do not have DOP authority to sanction this amount. Please forward to a higher authority.`,
        });
      }
    }
    const sanctionAttachmentPath = `/uploads/sanction/${req.file.filename}`;
    await prisma.$transaction([
      prisma.estimate.update({
        where: { id: parseInt(req.params.id) },
        data: {
          approval_status: 'Sanctioned',
          sanction_number,
          sanction_date: new Date(sanction_date),
          sanction_attachment: sanctionAttachmentPath,
        },
      }),
      prisma.approvalRemark.create({
        data: {
          estimate_id: parseInt(req.params.id),
          approving_authority: req.user.id,
          designation: req.user.designation,
          action_date: new Date(),
          action_taken: 'Sanctioned',
          remarks: remarks || `Sanction No: ${sanction_number}, Date: ${sanction_date}`,
        },
      }),
    ]);
    const updated = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: ESTIMATE_INCLUDE,
    });
    res.json({ success: true, message: 'Estimate sanctioned. AO may now generate WIM.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/reject', authenticate, async (req, res) => {
  try {
    const { remarks } = req.body;
    await prisma.$transaction([
      prisma.estimate.update({ where: { id: parseInt(req.params.id) }, data: { approval_status: 'Rejected' } }),
      prisma.approvalRemark.create({
        data: {
          estimate_id: parseInt(req.params.id),
          approving_authority: req.user.id,
          designation: req.user.designation,
          action_date: new Date(),
          action_taken: 'Rejected',
          remarks: remarks || 'Rejected',
        },
      }),
    ]);
    res.json({ success: true, message: 'Estimate rejected' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const estimate = await prisma.estimate.findUnique({
      where: { id: parseInt(req.params.id) },
      include: ESTIMATE_INCLUDE,
    });
    if (!estimate) return res.status(404).json({ success: false, message: 'Estimate not found' });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Estimate_${estimate.estimate_number}.pdf`);
    doc.pipe(res);
    generateEstimatePDF(doc, estimate);
    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
