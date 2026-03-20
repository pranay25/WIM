const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_email@gmail.com') {
    console.log(`[EMAIL SKIPPED - not configured] To: ${to}, Subject: ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({
      from: `"Jhalawar WMS" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error('Email send error:', err.message);
  }
};

const notifications = {
  estimateSubmitted: async (estimate, ae) => {
    await sendEmail({
      to: ae.email,
      subject: `[WMS] Estimate ${estimate.estimate_number} submitted for review`,
      html: `<p>Dear ${ae.first_name},</p>
             <p>Estimate <strong>${estimate.estimate_number}</strong> for work "<strong>${estimate.work_name}</strong>" has been submitted by JE for your review.</p>
             <p>Estimated Amount: ₹${Number(estimate.estimated_amount).toLocaleString('en-IN')}</p>
             <p>Please login to WMS to review and approve.</p>`,
    });
  },

  estimateApprovedByAE: async (estimate, ee) => {
    await sendEmail({
      to: ee.email,
      subject: `[WMS] Estimate ${estimate.estimate_number} approved by AE`,
      html: `<p>Dear ${ee.first_name},</p>
             <p>Estimate <strong>${estimate.estimate_number}</strong> for work "<strong>${estimate.work_name}</strong>" has been approved by AE and forwarded to you.</p>
             <p>Estimated Amount: ₹${Number(estimate.estimated_amount).toLocaleString('en-IN')}</p>`,
    });
  },

  estimateApprovedByEE: async (estimate, ao) => {
    await sendEmail({
      to: ao.email,
      subject: `[WMS] Estimate ${estimate.estimate_number} - Budget check required`,
      html: `<p>Dear ${ao.first_name},</p>
             <p>Estimate <strong>${estimate.estimate_number}</strong> requires budget availability check before sanction.</p>
             <p>Estimated Amount: ₹${Number(estimate.estimated_amount).toLocaleString('en-IN')}</p>`,
    });
  },

  workSanctioned: async (estimate, wim, recipients) => {
    for (const recipient of recipients) {
      await sendEmail({
        to: recipient.email,
        subject: `[WMS] Work Sanctioned - WIM No: ${wim.full_wim_number}`,
        html: `<p>Dear ${recipient.first_name},</p>
               <p>Work "<strong>${estimate.work_name}</strong>" has been sanctioned.</p>
               <p><strong>WIM Number: ${wim.full_wim_number}</strong></p>
               <p>Sanctioned Amount: ₹${Number(wim.sanctioned_amount).toLocaleString('en-IN')}</p>
               <p>This WIM number must be quoted on all material indents for this work.</p>`,
      });
    }
  },

  indentSubmittedToAE: async (indent, wim, ae) => {
    await sendEmail({
      to: ae.email,
      subject: `[WMS] Material Indent ${indent.indent_number} submitted for review`,
      html: `<p>Dear ${ae.first_name},</p>
             <p>Material Indent <strong>${indent.indent_number}</strong> has been submitted by JE for your review.</p>
             <p>WIM: <strong>${wim.full_wim_number}</strong> - ${wim.work_name}</p>
             <p>Please login to WMS to review and approve.</p>`,
    });
  },

  indentSubmitted: async (indent, wim, acos) => {
    await sendEmail({
      to: acos.email,
      subject: `[WMS] Material Indent ${indent.indent_number} received`,
      html: `<p>Dear ${acos.first_name},</p>
             <p>Material Indent <strong>${indent.indent_number}</strong> has been submitted for WIM: <strong>${wim.full_wim_number}</strong>.</p>
             <p>Please login to WMS to process the indent.</p>`,
    });
  },

  materialIssued: async (sin, ao) => {
    await sendEmail({
      to: ao.email,
      subject: `[WMS] SIN ${sin.sin_number} issued - Budget debit pending`,
      html: `<p>Dear ${ao.first_name},</p>
             <p>Store Issue Note <strong>${sin.sin_number}</strong> has been created. Total amount: ₹${Number(sin.total_issue_amount).toLocaleString('en-IN')}.</p>
             <p>Please process the budget debit at current store rate.</p>`,
    });
  },

  atdReceived: async (atd, acos) => {
    await sendEmail({
      to: acos.email,
      subject: `[WMS] ATD ${atd.atd_number} received for verification`,
      html: `<p>Dear ${acos.first_name},</p>
             <p>ATD <strong>${atd.atd_number}</strong> has been received. Amount: ₹${Number(atd.atd_amount).toLocaleString('en-IN')}.</p>
             <p>Please verify and update the ATD status.</p>`,
    });
  },

  atdVerified: async (atd, ao) => {
    await sendEmail({
      to: ao.email,
      subject: `[WMS] ATD ${atd.atd_number} verified - Action required`,
      html: `<p>Dear ${ao.first_name},</p>
             <p>ATD <strong>${atd.atd_number}</strong> has been verified by ACOS. Please process the ATD booking.</p>`,
    });
  },
};

module.exports = { sendEmail, notifications };
