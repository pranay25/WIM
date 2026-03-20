const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');
const { notifications } = require('../utils/emailService');

const prisma = new PrismaClient();

async function generateAtdNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.atdRegister.count();
  return `ATD-${year}-${String(count + 1).padStart(4, '0')}`;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const atds = await prisma.atdRegister.findMany({
      include: {
        srn: true,
        circle_ao: { select: { id: true, first_name: true, last_name: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    const data = atds.map(atd => {
      const srnAmount = Number(atd.srn?.total_amount || 0);
      const atdAmount = Number(atd.atd_amount || 0);
      const paymentStatus = atdAmount >= srnAmount ? 'Complete_Paid' : (atdAmount > 0 ? 'Partially_Paid' : 'Pending');
      const remainingBalance = Math.max(0, srnAmount - atdAmount);
      return {
        ...atd,
        payment_status: paymentStatus,
        srn_total_amount: srnAmount,
        remaining_balance: remainingBalance,
      };
    });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('AO', 'ADMIN'), async (req, res) => {
  try {
    const atd_number = await generateAtdNumber();
    const body = { ...req.body };
    if (body.atd_date) body.atd_date = new Date(body.atd_date);
    if (body.srn_id) body.srn_id = parseInt(body.srn_id, 10);
    if (body.atd_amount) body.atd_amount = Number(body.atd_amount);
    const atd = await prisma.atdRegister.create({
      data: { ...body, atd_number, circle_ao_id: req.user.id },
    });

    const acos = await prisma.user.findFirst({ where: { designation: 'ACOS', is_active: true } });
    if (acos) await notifications.atdReceived(atd, acos);

    res.status(201).json({ success: true, message: 'ATD created', data: atd });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { atd_status } = req.body;
    const atd = await prisma.atdRegister.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });

    if (atd_status === 'Verified_by_ACOS') {
      const ao = await prisma.user.findFirst({ where: { designation: 'AO', is_active: true } });
      if (ao) await notifications.atdVerified(atd, ao);
    }

    res.json({ success: true, message: 'ATD updated', data: atd });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
