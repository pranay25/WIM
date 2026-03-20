const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const { notifications } = require('../utils/emailService');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();

const depositUploadDir = path.join(__dirname, '../../uploads/deposit-receipts');
if (!fs.existsSync(depositUploadDir)) fs.mkdirSync(depositUploadDir, { recursive: true });

const depositReceiptUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => { cb(null, depositUploadDir); },
    filename: (req, file, cb) => {
      cb(null, 'DEP-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (/\.(pdf|jpg|jpeg|png)$/.test(ext) || file.mimetype === 'application/pdf' || file.mimetype?.startsWith('image/')) return cb(null, true);
    cb(new Error('Only PDF and image files (JPG, PNG) are allowed for deposit receipt'));
  }
});

async function generateIndentNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.materialIndent.count();
  return `IND-${year}-${String(count + 1).padStart(4, '0')}`;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const { wim_id } = req.query;
    const where = {};
    if (req.user.designation === 'JE') where.requested_by = req.user.id;
    if (wim_id) where.wim_id = parseInt(wim_id, 10);

    const indents = await prisma.materialIndent.findMany({
      where,
      include: {
        wim: { include: { budget_head: true, estimate: { select: { work_type: true } } } },
        requester: { select: { id: true, first_name: true, last_name: true, designation: true } },
        approver: { select: { id: true, first_name: true, last_name: true, designation: true } },
        sin_records: true,
      },
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: indents });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const indent = await prisma.materialIndent.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        wim: { include: { budget_head: true, estimate: true } },
        requester: { select: { id: true, first_name: true, last_name: true, designation: true } },
        approver: { select: { id: true, first_name: true, last_name: true, designation: true } },
        sin_records: { include: { materials: { include: { material: true } } } },
      },
    });
    if (!indent) return res.status(404).json({ success: false, message: 'Indent not found' });
    res.json({ success: true, data: indent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('JE', 'AE', 'ADMIN'), depositReceiptUpload.single('deposit_receipt_file'), async (req, res) => {
  try {
    const { wim_id, sub_division, purpose, remarks, deposit_receipt_no, deposit_receipt_date } = req.body;
    const wimId = parseInt(wim_id, 10);

    const wim = await prisma.wimRegister.findUnique({
      where: { id: wimId },
      include: { estimate: { select: { work_type: true } } },
    });
    if (!wim) return res.status(404).json({ success: false, message: 'WIM not found' });
    if (wim.wim_status === 'Closed') {
      return res.status(400).json({ success: false, message: 'Cannot raise indent for a Closed WIM — all materials have been issued' });
    }
    if (!['Active', 'Partial'].includes(wim.wim_status)) {
      return res.status(400).json({ success: false, message: `WIM status is "${wim.wim_status}" — indent cannot be raised` });
    }

    const isDepositWork = wim.estimate?.work_type === 'Deposit_Work';
    if (isDepositWork) {
      if (!deposit_receipt_no || !deposit_receipt_date) {
        return res.status(400).json({ success: false, message: 'Deposit Work: Receipt No and Receipt Date are required' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Deposit Work: Deposit receipt attachment (PDF or image) is required before issuing indent' });
      }
    }

    const indent_number = await generateIndentNumber();
    const data = {
      indent_number,
      wim_id: wimId,
      indent_date: new Date(),
      requested_by: req.user.id,
      sub_division,
      purpose,
      remarks,
    };
    if (isDepositWork) {
      data.deposit_receipt_no = deposit_receipt_no;
      data.deposit_receipt_date = new Date(deposit_receipt_date);
      data.deposit_receipt_attachment = `/uploads/deposit-receipts/${req.file.filename}`;
    }

    const indent = await prisma.materialIndent.create({ data });

    res.status(201).json({ success: true, message: 'Indent created', data: indent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const indent = await prisma.materialIndent.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, message: 'Indent updated', data: indent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/submit', authenticate, authorize('JE'), async (req, res) => {
  try {
    const indent = await prisma.materialIndent.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { requester: true },
    });
    if (!indent) return res.status(404).json({ success: false, message: 'Indent not found' });
    if (indent.indent_status !== 'Draft') {
      return res.status(400).json({ success: false, message: 'Only Draft indents can be submitted' });
    }

    const updated = await prisma.materialIndent.update({
      where: { id: parseInt(req.params.id) },
      data: { indent_status: 'Submitted_to_AE' },
      include: { wim: true },
    });

    if (indent.requester.reporting_to) {
      const ae = await prisma.user.findUnique({ where: { id: indent.requester.reporting_to } });
      if (ae) await notifications.indentSubmittedToAE(updated, updated.wim, ae);
    }

    res.json({ success: true, message: 'Indent submitted to AE for review', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/approve', authenticate, authorize('AE'), async (req, res) => {
  try {
    const { remarks } = req.body;
    const indent = await prisma.materialIndent.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!indent) return res.status(404).json({ success: false, message: 'Indent not found' });
    if (indent.indent_status !== 'Submitted_to_AE') {
      return res.status(400).json({ success: false, message: 'Only indents submitted to AE can be approved' });
    }

    const updated = await prisma.materialIndent.update({
      where: { id: parseInt(req.params.id) },
      data: {
        indent_status: 'Approved_by_AE',
        approved_by: req.user.id,
        approval_date: new Date(),
        approval_remarks: remarks || 'Approved',
      },
      include: { wim: true },
    });

    res.json({ success: true, message: 'Indent approved', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/submit-to-acos', authenticate, authorize('AE'), async (req, res) => {
  try {
    const indent = await prisma.materialIndent.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!indent) return res.status(404).json({ success: false, message: 'Indent not found' });
    if (indent.indent_status !== 'Approved_by_AE') {
      return res.status(400).json({ success: false, message: 'Only approved indents can be submitted to ACOS' });
    }

    const updated = await prisma.materialIndent.update({
      where: { id: parseInt(req.params.id) },
      data: { indent_status: 'Submitted_to_ACOS' },
      include: { wim: true },
    });

    const acos = await prisma.user.findFirst({ where: { designation: 'ACOS', is_active: true } });
    if (acos) await notifications.indentSubmitted(updated, updated.wim, acos);

    res.json({ success: true, message: 'Indent submitted to ACOS', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:id/reject', authenticate, authorize('AE'), async (req, res) => {
  try {
    const { remarks } = req.body;
    const indent = await prisma.materialIndent.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!indent) return res.status(404).json({ success: false, message: 'Indent not found' });
    if (indent.indent_status !== 'Submitted_to_AE') {
      return res.status(400).json({ success: false, message: 'Only indents submitted to AE can be rejected' });
    }

    const updated = await prisma.materialIndent.update({
      where: { id: parseInt(req.params.id) },
      data: {
        indent_status: 'Rejected',
        approved_by: req.user.id,
        approval_date: new Date(),
        approval_remarks: remarks || 'Rejected',
      },
    });

    res.json({ success: true, message: 'Indent rejected', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
