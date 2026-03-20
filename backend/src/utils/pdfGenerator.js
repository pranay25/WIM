const PDFDocument = require('pdfkit');

const COMPANY_NAME = 'JHALAWAR VIDYUT VITRAN NIGAM LIMITED';
const LINE = '='.repeat(70);
const DLINE = '-'.repeat(70);

function formatCurrency(amount) {
  return `Rs. ${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function addHeader(doc, title) {
  doc.font('Helvetica-Bold').fontSize(14).text(COMPANY_NAME, { align: 'center' });
  doc.font('Helvetica-Bold').fontSize(12).text(title, { align: 'center' });
  doc.moveDown(0.5);
  doc.font('Helvetica').fontSize(10).text(LINE);
  doc.moveDown(0.3);
}

function addTableRow(doc, cols, widths, isHeader = false) {
  const startX = doc.page.margins.left;
  let x = startX;
  const y = doc.y;
  const rowHeight = 18;

  cols.forEach((col, i) => {
    if (isHeader) {
      doc.font('Helvetica-Bold').fontSize(9);
    } else {
      doc.font('Helvetica').fontSize(9);
    }
    doc.text(String(col), x + 2, y + 3, { width: widths[i] - 4, lineBreak: false });
    x += widths[i];
  });
  doc.y = y + rowHeight;
}

const generateEstimatePDF = (doc, estimate) => {
  addHeader(doc, 'WORK ESTIMATE');

  doc.font('Helvetica-Bold').fontSize(10);
  doc.text(`Estimate No: ${estimate.estimate_number}`, { continued: true });
  doc.text(`          Date: ${formatDate(estimate.date_of_preparation)}`, { align: 'right' });
  doc.font('Helvetica').fontSize(10);
  doc.text(`Work Name: ${estimate.work_name}`);
  doc.text(`Work Location: ${estimate.work_location}`);
  doc.text(`Sub Division: ${estimate.sub_division}`);
  doc.text(`Budget Head: ${estimate.budget_head?.budget_head_name || ''}`);
  doc.text(`Work Type: ${estimate.work_type?.replace(/_/g, ' ')}`);
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.moveDown(0.3);

  // Materials table
  doc.font('Helvetica-Bold').fontSize(11).text('MATERIAL DETAILS');
  doc.moveDown(0.3);
  doc.text(DLINE);

  const matWidths = [40, 200, 50, 60, 80, 100];
  addTableRow(doc, ['S.No', 'Material Name', 'Unit', 'Qty', 'Rate (Rs.)', 'Amount (Rs.)'], matWidths, true);
  doc.text(DLINE);

  let grandTotal = 0;
  (estimate.materials || []).forEach((m, i) => {
    const lineTotal = Number(m.line_total);
    grandTotal += lineTotal;
    addTableRow(doc, [
      i + 1,
      m.material?.material_name || '',
      m.unit_of_measurement,
      Number(m.quantity),
      Number(m.issue_rate).toFixed(2),
      lineTotal.toFixed(2),
    ], matWidths);
  });

  doc.text(DLINE);
  doc.font('Helvetica-Bold').fontSize(10).text(`Grand Total: ${formatCurrency(grandTotal)}`, { align: 'right' });
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.moveDown(0.3);

  // Dismantled materials
  if (estimate.dismantled_materials?.length > 0) {
    doc.font('Helvetica-Bold').fontSize(11).text('DISMANTLED MATERIAL DETAILS');
    doc.moveDown(0.3);
    doc.text(DLINE);

    const dmWidths = [40, 160, 50, 60, 70, 80, 90];
    addTableRow(doc, ['S.No', 'Material Name', 'Unit', 'Qty', 'Rate', 'Amount', 'Type'], dmWidths, true);
    doc.text(DLINE);

    let dismantledTotal = 0;
    estimate.dismantled_materials.forEach((m, i) => {
      const lineTotal = Number(m.line_total);
      dismantledTotal += lineTotal;
      addTableRow(doc, [
        i + 1,
        m.material?.material_name || '',
        m.unit_of_measurement,
        Number(m.quantity),
        Number(m.rate).toFixed(2),
        lineTotal.toFixed(2),
        m.material_type?.replace(/_/g, ' '),
      ], dmWidths);
    });

    doc.text(DLINE);
    doc.font('Helvetica-Bold').fontSize(10).text(`Dismantled Total: ${formatCurrency(dismantledTotal)}`, { align: 'right' });
    doc.moveDown(0.5);
    doc.text(LINE);
    doc.moveDown(0.3);
  }

  // JPR5-969 Summary
  const A = grandTotal;
  const B = A * 0.10;
  const C = A * 0.10;
  const dismantledTotal = (estimate.dismantled_materials || []).reduce((s, m) => s + Number(m.line_total), 0);
  const I = dismantledTotal * 0.10;
  const D = A + B + C + I;
  const F = D * 0.20;
  const G = D + F;

  const transformerCost = (estimate.dismantled_materials || [])
    .filter(m => m.material_type === 'Transformer')
    .reduce((s, m) => s + Number(m.line_total), 0);
  const lineCost = (estimate.dismantled_materials || [])
    .filter(m => m.material_type === 'Line_Material')
    .reduce((s, m) => s + Number(m.line_total), 0);
  const tRebate = transformerCost * 0.50;
  const lRebate = lineCost * 0.25;
  const totalRebate = tRebate + lRebate;
  const netCost = G - totalRebate;

  doc.font('Helvetica-Bold').fontSize(11).text('ESTIMATE SUMMARY (As per JPR5-969)');
  doc.moveDown(0.3);
  doc.text(DLINE);
  doc.font('Helvetica').fontSize(10);
  doc.text(`A = New Material Cost                    : ${formatCurrency(A)}`);
  doc.text(`B = Labour Cost (10% of A)               : ${formatCurrency(B)}`);
  doc.text(`C = Civil Work (10% of A)                : ${formatCurrency(C)}`);
  doc.text(`I = Dismantled Cost (10% of Dismantled)  : ${formatCurrency(I)}`);
  doc.text(`D = A + B + C + I                        : ${formatCurrency(D)}`);
  doc.text(`F = Overhead Charges (20% of D)          : ${formatCurrency(F)}`);
  doc.font('Helvetica-Bold').text(`G = Total Estimate Cost (D + F)          : ${formatCurrency(G)}`);
  doc.moveDown(0.3);
  doc.text(DLINE);
  doc.font('Helvetica').text('REBATE TO CONSUMER');
  doc.text(`Transformer Rebate (50%)                 : ${formatCurrency(tRebate)}`);
  doc.text(`Line Material Rebate (25%)               : ${formatCurrency(lRebate)}`);
  doc.text(`Total Rebate                             : ${formatCurrency(totalRebate)}`);
  doc.text(DLINE);
  doc.font('Helvetica-Bold').fontSize(11).text(`NET ESTIMATE COST (G - Rebate)           : ${formatCurrency(netCost)}`);
  doc.moveDown(0.5);
  doc.text(LINE);

  doc.font('Helvetica').fontSize(10);
  doc.text(`SLD Enclosed: ${estimate.sld_enclosed ? 'Yes' : 'No'}`);
  if (estimate.notes) doc.text(`Notes: ${estimate.notes}`);
  doc.text(LINE);
  doc.text(`Prepared By: ${estimate.preparer?.first_name || ''} ${estimate.preparer?.last_name || ''}          Designation: Junior Engineer`);
  doc.text(LINE);
};

const generateWIMPDF = (doc, wim) => {
  addHeader(doc, 'WORK IDENTIFICATION MEMORY (WIM)');

  doc.font('Helvetica-Bold').fontSize(12).text(`WIM Number: ${wim.full_wim_number}`, { align: 'center' });
  doc.font('Helvetica').fontSize(10).text(`Date of Sanction: ${formatDate(wim.date_of_sanction)}`, { align: 'center' });
  if (wim.sanction_number) {
    doc.font('Helvetica').fontSize(10).text(`Sanction No: ${wim.sanction_number}`, { align: 'center' });
  }
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.moveDown(0.3);

  doc.font('Helvetica').fontSize(11);
  doc.text(`Work Name: ${wim.work_name}`);
  doc.text(`Sub Division: ${wim.sub_division_code}`);
  doc.text(`Budget Head: ${wim.budget_head?.budget_head_name || ''}`);
  doc.font('Helvetica-Bold').text(`Sanctioned Amount: ${formatCurrency(wim.sanctioned_amount)}`);
  doc.font('Helvetica').text(`Sanctioned By: ${wim.sanctioner?.first_name || ''} ${wim.sanctioner?.last_name || ''}`);
  if (wim.sanction_number) doc.text(`Sanction No: ${wim.sanction_number}    Date: ${formatDate(wim.date_of_sanction)}`);
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.moveDown(0.3);
  doc.font('Helvetica-Bold').fontSize(10).text('This WIM number must be quoted on all material indents for this work.', { align: 'center' });
  doc.moveDown(0.5);
  doc.text(LINE);
};

const generateSINPDF = (doc, sin) => {
  addHeader(doc, 'STORE ISSUE NOTE');

  doc.font('Helvetica-Bold').fontSize(10);
  doc.text(`SIN Number: ${sin.sin_number}`, { continued: true });
  doc.text(`          Date: ${formatDate(sin.issue_date)}`, { align: 'right' });
  doc.font('Helvetica').fontSize(10);
  doc.text(`WIM Number: ${sin.wim?.full_wim_number || ''}`);
  doc.text(`Work Name: ${sin.wim?.work_name || ''}`);
  doc.text(`Issued To: ${sin.recipient?.first_name || ''} ${sin.recipient?.last_name || ''}     Sub Division: ${sin.wim?.sub_division_code || ''}`);
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.moveDown(0.3);

  doc.font('Helvetica-Bold').fontSize(11).text('MATERIAL ISSUED');
  doc.moveDown(0.3);
  doc.text(DLINE);

  const widths = [40, 200, 50, 60, 80, 100];
  addTableRow(doc, ['S.No', 'Material Name', 'Unit', 'Qty', 'Rate (Rs.)', 'Amount (Rs.)'], widths, true);
  doc.text(DLINE);

  let total = 0;
  (sin.materials || []).forEach((m, i) => {
    const amt = Number(m.amount);
    total += amt;
    addTableRow(doc, [
      i + 1,
      m.material?.material_name || '',
      m.unit_of_measurement,
      Number(m.issued_quantity),
      Number(m.rate_at_issue).toFixed(2),
      amt.toFixed(2),
    ], widths);
  });

  doc.text(DLINE);
  doc.font('Helvetica-Bold').fontSize(10).text(`Total Issue Amount: ${formatCurrency(total)}`, { align: 'right' });
  doc.moveDown(0.5);
  doc.text(LINE);

  doc.font('Helvetica').fontSize(10);
  doc.text(`Issued By: ${sin.issuer?.first_name || ''} ${sin.issuer?.last_name || ''}`);
  doc.text(`Budget Debit Status: ${sin.budget_debit_status}`);
  doc.text(LINE);
  doc.font('Helvetica-Bold').text('Copy 1: ACOS | Copy 2: AE | Copy 3: Accounts Officer');
  doc.text(LINE);
};

const generateSRNPDF = (doc, srn) => {
  addHeader(doc, 'STORE RECEIVE NOTE');

  doc.font('Helvetica-Bold').fontSize(10);
  doc.text(`SRN Number: ${srn.srn_number}`, { continued: true });
  doc.text(`          Date: ${formatDate(srn.receive_date)}`, { align: 'right' });
  doc.font('Helvetica').fontSize(10);
  doc.text(`Supplier: ${srn.supplier_name}`);
  doc.text(`Invoice No: ${srn.invoice_number}     Invoice Date: ${formatDate(srn.invoice_date)}`);
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.moveDown(0.3);

  doc.font('Helvetica-Bold').fontSize(11).text('MATERIAL RECEIVED');
  doc.moveDown(0.3);
  doc.text(DLINE);

  const widths = [40, 200, 50, 70, 80, 100];
  addTableRow(doc, ['S.No', 'Material Name', 'Unit', 'Qty', 'Rate (Rs.)', 'Amount (Rs.)'], widths, true);
  doc.text(DLINE);

  let total = 0;
  (srn.materials || []).forEach((m, i) => {
    const lineTotal = Number(m.line_total);
    total += lineTotal;
    addTableRow(doc, [
      i + 1,
      m.material?.material_name || '',
      m.unit_of_measurement,
      Number(m.received_quantity),
      Number(m.rate).toFixed(2),
      lineTotal.toFixed(2),
    ], widths);
  });

  doc.text(DLINE);
  doc.font('Helvetica-Bold').fontSize(10).text(`Total Amount: ${formatCurrency(total)}`, { align: 'right' });
  doc.moveDown(0.5);
  doc.text(LINE);
  doc.font('Helvetica').fontSize(10);
  doc.text(`Received By: ${srn.receiver?.first_name || ''} ${srn.receiver?.last_name || ''}`);
  doc.text(LINE);
};

module.exports = { generateEstimatePDF, generateWIMPDF, generateSINPDF, generateSRNPDF };
