const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth');

const prisma = new PrismaClient();

/** Form/JSON sends numbers as strings; Prisma expects Int | null for reporting_to */
function parseOptionalUserId(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, employee_id: true, first_name: true, last_name: true,
        designation: true, department: true, mobile_number: true,
        email: true, is_active: true, reporting_to: true, created_at: true,
        supervisor: { select: { id: true, first_name: true, last_name: true, designation: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, authorize('SE', 'EE', 'ADMIN'), async (req, res) => {
  try {
    const { employee_id, first_name, last_name, designation, department, mobile_number, email, password, reporting_to } = req.body;
    const hashed = await bcrypt.hash(password || 'Welcome@123', 10);

    const user = await prisma.user.create({
      data: {
        employee_id,
        first_name,
        last_name,
        designation,
        department,
        mobile_number,
        email,
        password: hashed,
        reporting_to: parseOptionalUserId(reporting_to),
      },
    });

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({ success: true, message: 'User created successfully', data: userWithoutPassword });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Employee ID or email already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, authorize('SE', 'EE', 'ADMIN'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const {
      employee_id,
      first_name,
      last_name,
      designation,
      department,
      mobile_number,
      email,
      password,
      reporting_to,
    } = req.body;

    const updateData = {};
    if (employee_id !== undefined) updateData.employee_id = employee_id;
    if (first_name !== undefined) updateData.first_name = first_name;
    if (last_name !== undefined) updateData.last_name = last_name;
    if (designation !== undefined) updateData.designation = designation;
    if (department !== undefined) updateData.department = department;
    if (mobile_number !== undefined) updateData.mobile_number = mobile_number;
    if (email !== undefined) updateData.email = email;
    if (reporting_to !== undefined) updateData.reporting_to = parseOptionalUserId(reporting_to);
    if (password) updateData.password = await bcrypt.hash(password, 10);

    const user = await prisma.user.update({ where: { id }, data: updateData });
    const { password: _, ...userWithoutPassword } = user;
    res.json({ success: true, message: 'User updated', data: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', authenticate, authorize('SE', 'ADMIN'), async (req, res) => {
  try {
    await prisma.user.update({ where: { id: parseInt(req.params.id) }, data: { is_active: false } });
    res.json({ success: true, message: 'User deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
