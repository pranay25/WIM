const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const PDFDocument = require('pdfkit');

const prisma = new PrismaClient();

function toCSV(rows, columns) {
  const header = columns.join(',');
  const lines = rows.map(r => columns.map(c => {
    const v = r[c];
    const s = v == null ? '' : String(v);
    return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(','));
  return '\uFEFF' + [header, ...lines].join('\r\n');
}

function sendPDFTable(res, title, columns, rows, filename) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  doc.pipe(res);
  doc.font('Helvetica-Bold').fontSize(14).text(title, { align: 'center' });
  doc.moveDown(0.5);
  doc.font('Helvetica').fontSize(9);
  const colWidths = columns.map(() => 70);
  const startX = doc.page.margins.left;
  let y = doc.y;
  columns.forEach((col, i) => {
    doc.text(String(col).slice(0, 12), startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), y, { width: colWidths[i] });
  });
  doc.moveDown(0.3);
  rows.slice(0, 25).forEach(row => {
    y = doc.y;
    columns.forEach((col, i) => {
      doc.text(String(row[col] ?? '').slice(0, 14), startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0), y, { width: colWidths[i] });
    });
    doc.moveDown(0.2);
  });
  if (rows.length > 25) doc.text(`... and ${rows.length - 25} more rows`, { align: 'center' });
  doc.end();
}

router.get('/budget-utilization', authenticate, async (req, res) => {
  try {
    const { financial_year } = req.query;
    const where = financial_year ? { financial_year } : {};

    const heads = await prisma.budgetHead.findMany({
      where,
      include: { wim_records: { include: { indents: true } } },
    });

    const data = heads.map(h => ({
      id: h.id,
      budget_head_code: h.budget_head_code,
      budget_head_name: h.budget_head_name,
      financial_year: h.financial_year,
      sanctioned_amount: Number(h.sanctioned_amount),
      provisional_debit: Number(h.provisional_debit),
      final_debit: Number(h.final_debit),
      available_balance: Number(h.sanctioned_amount) - Number(h.provisional_debit),
      utilization_percent: h.sanctioned_amount > 0
        ? ((Number(h.provisional_debit) / Number(h.sanctioned_amount)) * 100).toFixed(2)
        : 0,
    }));

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/works-by-subdivision', authenticate, async (req, res) => {
  try {
    const { sub_division, financial_year } = req.query;
    const where = {};
    if (sub_division) where.sub_division = sub_division;

    const estimates = await prisma.estimate.findMany({
      where,
      include: {
        budget_head: true,
        preparer: { select: { first_name: true, last_name: true } },
        wim_records: true,
      },
      orderBy: { created_at: 'desc' },
    });

    res.json({ success: true, data: estimates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/inventory', authenticate, async (req, res) => {
  try {
    const inventory = await prisma.storeInventory.findMany({
      include: {
        material: {
          include: {
            current_rates: { orderBy: { effective_from: 'desc' }, take: 1 },
          },
        },
      },
    });

    const data = inventory.map(inv => {
      const currentStock = Number(inv.opening_stock) + Number(inv.received_quantity) - Number(inv.issued_quantity);
      const currentRate = inv.material.current_rates[0]?.current_rate || 0;
      return {
        material_code: inv.material.material_code,
        material_name: inv.material.material_name,
        category: inv.material.material_category,
        unit: inv.unit_of_measurement,
        opening_stock: Number(inv.opening_stock),
        received: Number(inv.received_quantity),
        issued: Number(inv.issued_quantity),
        current_stock: currentStock,
        current_rate: Number(currentRate),
        stock_value: currentStock * Number(currentRate),
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/pending-approvals', authenticate, async (req, res) => {
  try {
    const pendingStatuses = {
      AE: ['Submitted_to_AE'],
      EE: ['Submitted_to_EE'],
      SE: ['Submitted_to_SE'],
      AO: ['Submitted_to_AO'],
      ADMIN: ['Submitted_to_AE', 'Submitted_to_EE', 'Submitted_to_SE', 'Submitted_to_AO'],
    };

    const statuses = pendingStatuses[req.user.designation] || [];
    const estimates = await prisma.estimate.findMany({
      where: statuses.length > 0 ? { approval_status: { in: statuses } } : {},
      include: {
        budget_head: true,
        preparer: { select: { first_name: true, last_name: true, designation: true } },
      },
      orderBy: { created_at: 'asc' },
    });

    res.json({ success: true, data: estimates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/wim-consumption', authenticate, async (req, res) => {
  try {
    const { wim_id } = req.query;
    const where = wim_id ? { wim_id: parseInt(wim_id) } : {};

    const sins = await prisma.storeIssueNote.findMany({
      where,
      include: {
        wim: { include: { budget_head: true } },
        materials: { include: { material: true } },
      },
    });

    const summary = {};
    sins.forEach(sin => {
      const wimNo = sin.wim?.full_wim_number;
      if (!summary[wimNo]) {
        summary[wimNo] = {
          wim_number: wimNo,
          work_name: sin.wim?.work_name,
          sanctioned_amount: Number(sin.wim?.sanctioned_amount),
          total_issued: 0,
          materials: [],
        };
      }
      summary[wimNo].total_issued += Number(sin.total_issue_amount);
      sin.materials.forEach(m => {
        summary[wimNo].materials.push({
          material_name: m.material?.material_name,
          quantity: Number(m.issued_quantity),
          rate: Number(m.rate_at_issue),
          amount: Number(m.amount),
        });
      });
    });

    res.json({ success: true, data: Object.values(summary) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// AO Register exports (Excel/PDF/CSV)
router.get('/export/atd-register', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const atds = await prisma.atdRegister.findMany({
      include: { srn: true, circle_ao: { select: { first_name: true, last_name: true } } },
      orderBy: { created_at: 'desc' },
    });
    const rows = atds.map(a => ({
      atd_number: a.atd_number,
      atd_date: a.atd_date,
      supplier_name: a.supplier_name,
      atd_amount: a.atd_amount,
      srn_number: a.srn?.srn_number,
      srn_total: a.srn?.total_amount,
      payment_status: Number(a.atd_amount) >= Number(a.srn?.total_amount || 0) ? 'Complete_Paid' : (Number(a.atd_amount) > 0 ? 'Partially_Paid' : 'Pending'),
      atd_status: a.atd_status,
      circle_ao: a.circle_ao ? `${a.circle_ao.first_name} ${a.circle_ao.last_name}` : '',
    }));
    const format = (req.query.format || 'csv').toLowerCase();
    const cols = ['atd_number', 'atd_date', 'supplier_name', 'atd_amount', 'srn_number', 'srn_total', 'payment_status', 'atd_status', 'circle_ao'];
    if (format === 'pdf') return sendPDFTable(res, 'ATD Register', cols, rows, 'ATD_Register.pdf');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=ATD_Register.csv');
    res.send(toCSV(rows, cols));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/export/asset-register', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const assets = await prisma.assetRegister.findMany({
      include: { atd: true, budget_head: true },
      orderBy: { created_at: 'desc' },
    });
    const rows = assets.map(a => ({
      asset_number: a.asset_number,
      asset_name: a.asset_name,
      asset_value: a.asset_value,
      budget_head: a.budget_head?.budget_head_code,
      date_of_capitalization: a.date_of_capitalization,
      asset_status: a.asset_status,
      atd_number: a.atd?.atd_number,
    }));
    const format = (req.query.format || 'csv').toLowerCase();
    const cols = ['asset_number', 'asset_name', 'asset_value', 'budget_head', 'date_of_capitalization', 'asset_status', 'atd_number'];
    if (format === 'pdf') return sendPDFTable(res, 'Asset Register', cols, rows, 'Asset_Register.pdf');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=Asset_Register.csv');
    res.send(toCSV(rows, cols));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/export/wim-register', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const wims = await prisma.wimRegister.findMany({
      include: { estimate: true, budget_head: true, sanctioner: { select: { first_name: true, last_name: true } } },
      orderBy: { created_at: 'desc' },
    });
    const rows = wims.map(w => ({
      full_wim_number: w.full_wim_number,
      work_name: w.work_name,
      sanctioned_amount: w.sanctioned_amount,
      budget_head: w.budget_head?.budget_head_code,
      sub_division_code: w.sub_division_code,
      date_of_sanction: w.date_of_sanction,
      sanction_number: w.sanction_number,
      wim_status: w.wim_status,
      sanctioned_by: w.sanctioner ? `${w.sanctioner.first_name} ${w.sanctioner.last_name}` : '',
    }));
    const format = (req.query.format || 'csv').toLowerCase();
    const cols = ['full_wim_number', 'work_name', 'sanctioned_amount', 'budget_head', 'sub_division_code', 'date_of_sanction', 'sanction_number', 'wim_status', 'sanctioned_by'];
    if (format === 'pdf') return sendPDFTable(res, 'WIM Register', cols, rows, 'WIM_Register.pdf');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=WIM_Register.csv');
    res.send(toCSV(rows, cols));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/export/sin-register', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const sins = await prisma.storeIssueNote.findMany({
      include: { wim: true, issuer: true, recipient: true },
      orderBy: { created_at: 'desc' },
    });
    const rows = sins.map(s => ({
      sin_number: s.sin_number,
      issue_date: s.issue_date,
      wim_number: s.wim?.full_wim_number,
      work_name: s.wim?.work_name,
      total_issue_amount: s.total_issue_amount,
      budget_debit_status: s.budget_debit_status,
      issued_to: s.recipient ? `${s.recipient.first_name} ${s.recipient.last_name}` : '',
    }));
    const format = (req.query.format || 'csv').toLowerCase();
    const cols = ['sin_number', 'issue_date', 'wim_number', 'work_name', 'total_issue_amount', 'budget_debit_status', 'issued_to'];
    if (format === 'pdf') return sendPDFTable(res, 'SIN Register', cols, rows, 'SIN_Register.pdf');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=SIN_Register.csv');
    res.send(toCSV(rows, cols));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/export/srn-register', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const srns = await prisma.storeReceiveNote.findMany({
      include: { receiver: true },
      orderBy: { created_at: 'desc' },
    });
    const rows = srns.map(s => ({
      srn_number: s.srn_number,
      receive_date: s.receive_date,
      supplier_name: s.supplier_name,
      invoice_number: s.invoice_number,
      invoice_date: s.invoice_date,
      total_amount: s.total_amount,
      received_by: s.receiver ? `${s.receiver.first_name} ${s.receiver.last_name}` : '',
    }));
    const format = (req.query.format || 'csv').toLowerCase();
    const cols = ['srn_number', 'receive_date', 'supplier_name', 'invoice_number', 'invoice_date', 'total_amount', 'received_by'];
    if (format === 'pdf') return sendPDFTable(res, 'SRN Register', cols, rows, 'SRN_Register.pdf');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=SRN_Register.csv');
    res.send(toCSV(rows, cols));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: export entire database (Excel/CSV)
router.get('/export/database', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const format = (req.query.format || 'json').toLowerCase();
    const [
      users,
      budgetHeads,
      storeRateList,
      estimates,
      wimRegister,
      materialIndents,
      storeReceiveNotes,
      storeIssueNotes,
      atdRegister,
      assetRegister,
    ] = await Promise.all([
      prisma.user.findMany(),
      prisma.budgetHead.findMany(),
      prisma.storeRateList.findMany(),
      prisma.estimate.findMany(),
      prisma.wimRegister.findMany(),
      prisma.materialIndent.findMany(),
      prisma.storeReceiveNote.findMany(),
      prisma.storeIssueNote.findMany(),
      prisma.atdRegister.findMany(),
      prisma.assetRegister.findMany(),
    ]);
    const tables = {
      users: users.map(u => ({ ...u, password: '[REDACTED]' })),
      budget_heads: budgetHeads,
      store_rate_list: storeRateList,
      estimates,
      wim_register: wimRegister,
      material_indents: materialIndents,
      store_receive_notes: storeReceiveNotes,
      store_issue_notes: storeIssueNotes,
      atd_register: atdRegister,
      asset_register: assetRegister,
    };
    if (format === 'csv') {
      const sections = [];
      for (const [tableName, rows] of Object.entries(tables)) {
        if (rows.length === 0) continue;
        const plain = rows.map(r => {
          const o = {};
          for (const k of Object.keys(r)) {
            const v = r[k];
            o[k] = v == null ? '' : (v instanceof Date ? v.toISOString() : (typeof v === 'object' && v !== null && typeof v.toString === 'function' ? String(v) : v));
          }
          return o;
        });
        const cols = [...new Set(plain.flatMap(r => Object.keys(r)))];
        sections.push(`\nTable: ${tableName}\n` + toCSV(plain, cols));
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=WMS_Database_Export.csv');
      return res.send('\uFEFF' + sections.join('\n'));
    }
    res.json({ success: true, data: tables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/dashboard-stats', authenticate, async (req, res) => {
  try {
    const [
      totalEstimates,
      pendingEstimates,
      totalWims,
      activeWims,
      totalSrns,
      totalSins,
      pendingSins,
    ] = await Promise.all([
      prisma.estimate.count(),
      prisma.estimate.count({ where: { approval_status: { notIn: ['Draft', 'Sanctioned', 'Rejected'] } } }),
      prisma.wimRegister.count(),
      prisma.wimRegister.count({ where: { wim_status: 'Active' } }),
      prisma.storeReceiveNote.count(),
      prisma.storeIssueNote.count(),
      prisma.storeIssueNote.count({ where: { budget_debit_status: 'Pending' } }),
    ]);

    const budgetHeads = await prisma.budgetHead.findMany();
    const totalSanctioned = budgetHeads.reduce((s, h) => s + Number(h.sanctioned_amount), 0);
    const totalProvisional = budgetHeads.reduce((s, h) => s + Number(h.provisional_debit), 0);
    const totalFinal = budgetHeads.reduce((s, h) => s + Number(h.final_debit), 0);

    res.json({
      success: true,
      data: {
        estimates: { total: totalEstimates, pending: pendingEstimates },
        wim: { total: totalWims, active: activeWims },
        store: { srns: totalSrns, sins: totalSins, pending_debits: pendingSins },
        budget: {
          total_sanctioned: totalSanctioned,
          provisional_debit: totalProvisional,
          final_debit: totalFinal,
          available: totalSanctioned - totalProvisional,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
