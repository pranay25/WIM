const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('Admin@123', 10);

  // Super admin with access to everything
  await prisma.user.upsert({
    where: { employee_id: 'ADMIN001' },
    update: {},
    create: {
      employee_id: 'ADMIN001',
      first_name: 'Super',
      last_name: 'Admin',
      designation: 'ADMIN',
      department: 'Administration',
      mobile_number: '9999999999',
      email: 'admin@jvvnl.com',
      password: hashedPassword,
      is_active: true,
    },
  });

  const se = await prisma.user.upsert({
    where: { employee_id: 'SE001' },
    update: {},
    create: {
      employee_id: 'SE001',
      first_name: 'Rajesh',
      last_name: 'Sharma',
      designation: 'SE',
      department: 'Circle Office',
      mobile_number: '9876543210',
      email: 'se@jvvnl.com',
      password: hashedPassword,
      is_active: true,
    },
  });

  const ee = await prisma.user.upsert({
    where: { employee_id: 'EE001' },
    update: {},
    create: {
      employee_id: 'EE001',
      first_name: 'Suresh',
      last_name: 'Kumar',
      designation: 'EE',
      department: 'Division Office',
      mobile_number: '9876543211',
      email: 'ee@jvvnl.com',
      password: hashedPassword,
      reporting_to: se.id,
      is_active: true,
    },
  });

  const ao = await prisma.user.upsert({
    where: { employee_id: 'AO001' },
    update: {},
    create: {
      employee_id: 'AO001',
      first_name: 'Ramesh',
      last_name: 'Verma',
      designation: 'AO',
      department: 'Accounts',
      mobile_number: '9876543212',
      email: 'ao@jvvnl.com',
      password: hashedPassword,
      reporting_to: ee.id,
      is_active: true,
    },
  });

  const ae = await prisma.user.upsert({
    where: { employee_id: 'AE001' },
    update: {},
    create: {
      employee_id: 'AE001',
      first_name: 'Dinesh',
      last_name: 'Meena',
      designation: 'AE',
      department: 'Sub Division - 1',
      mobile_number: '9876543213',
      email: 'ae@jvvnl.com',
      password: hashedPassword,
      reporting_to: ee.id,
      is_active: true,
    },
  });

  const acos = await prisma.user.upsert({
    where: { employee_id: 'ACOS001' },
    update: {},
    create: {
      employee_id: 'ACOS001',
      first_name: 'Mahesh',
      last_name: 'Gupta',
      designation: 'ACOS',
      department: 'Store',
      mobile_number: '9876543214',
      email: 'acos@jvvnl.com',
      password: hashedPassword,
      reporting_to: ao.id,
      is_active: true,
    },
  });

  const je = await prisma.user.upsert({
    where: { employee_id: 'JE001' },
    update: {},
    create: {
      employee_id: 'JE001',
      first_name: 'Vijay',
      last_name: 'Singh',
      designation: 'JE',
      department: 'Sub Division - 1',
      mobile_number: '9876543215',
      email: 'je@jvvnl.com',
      password: hashedPassword,
      reporting_to: ae.id,
      is_active: true,
    },
  });

  console.log('Users seeded.');

  // Budget Heads
  const bh1 = await prisma.budgetHead.upsert({
    where: { budget_head_code: 'BH001' },
    update: {},
    create: {
      budget_head_code: 'BH001',
      budget_head_name: 'Distribution System Improvement',
      financial_year: '2025-26',
      sanctioned_amount: 5000000,
      provisional_debit: 0,
      final_debit: 0,
    },
  });

  const bh2 = await prisma.budgetHead.upsert({
    where: { budget_head_code: 'BH002' },
    update: {},
    create: {
      budget_head_code: 'BH002',
      budget_head_name: 'New Service Connection',
      financial_year: '2025-26',
      sanctioned_amount: 3000000,
      provisional_debit: 0,
      final_debit: 0,
    },
  });

  await prisma.budgetHead.upsert({
    where: { budget_head_code: 'DW' },
    update: {},
    create: {
      budget_head_code: 'DW',
      budget_head_name: 'Deposit Work',
      financial_year: '2025-26',
      sanctioned_amount: 0,
      provisional_debit: 0,
      final_debit: 0,
    },
  });

  console.log('Budget heads seeded.');

  // Store Rate List
  const materials = [
    { material_code: 'MAT001', material_name: '11KV AB Cable (3x120 sqmm)', material_category: 'Cable', unit_of_measurement: 'Meter', issue_rate: 250 },
    { material_code: 'MAT002', material_name: 'Disc Insulator', material_category: 'Hardware', unit_of_measurement: 'Nos', issue_rate: 150 },
    { material_code: 'MAT003', material_name: 'MS Pole 9M', material_category: 'Pole', unit_of_measurement: 'Nos', issue_rate: 8000 },
    { material_code: 'MAT004', material_name: '25KVA Transformer 11/0.4KV', material_category: 'Transformer', unit_of_measurement: 'Nos', issue_rate: 85000 },
    { material_code: 'MAT005', material_name: '63KVA Transformer 11/0.4KV', material_category: 'Transformer', unit_of_measurement: 'Nos', issue_rate: 120000 },
    { material_code: 'MAT006', material_name: 'ACSR Rabbit Conductor', material_category: 'Conductor', unit_of_measurement: 'Meter', issue_rate: 45 },
    { material_code: 'MAT007', material_name: 'Single Phase Energy Meter', material_category: 'Meter', unit_of_measurement: 'Nos', issue_rate: 1200 },
    { material_code: 'MAT008', material_name: 'Three Phase Energy Meter', material_category: 'Meter', unit_of_measurement: 'Nos', issue_rate: 3500 },
    { material_code: 'MAT009', material_name: 'GI Wire 8SWG', material_category: 'Conductor', unit_of_measurement: 'KG', issue_rate: 65 },
    { material_code: 'MAT010', material_name: 'HG Fuse Set', material_category: 'Hardware', unit_of_measurement: 'Set', issue_rate: 850 },
  ];

  for (const mat of materials) {
    const material = await prisma.storeRateList.upsert({
      where: { material_code: mat.material_code },
      update: {},
      create: {
        ...mat,
        effective_date: new Date('2025-04-01'),
      },
    });

    // Current rate
    await prisma.currentStoreRate.create({
      data: {
        material_id: material.id,
        current_rate: mat.issue_rate,
        effective_from: new Date('2025-04-01'),
        remarks: 'Initial rate as per rate list',
      },
    }).catch(() => {});

    // Inventory
    await prisma.storeInventory.upsert({
      where: { material_id: material.id },
      update: {},
      create: {
        material_id: material.id,
        material_code: mat.material_code,
        unit_of_measurement: mat.unit_of_measurement,
        opening_stock: 100,
        received_quantity: 0,
        issued_quantity: 0,
      },
    });
  }

  console.log('Store materials and inventory seeded.');

  // Delegation of Power
  const dopEntries = [
    { designation: 'AE', minimum_amount: 0, maximum_amount: 25000, financial_year: '2025-26', remarks: 'AE can sanction below 25K' },
    { designation: 'EE', minimum_amount: 25000, maximum_amount: 200000, financial_year: '2025-26', remarks: 'EE can sanction 25K to 2 Lakhs' },
    { designation: 'SE', minimum_amount: 200000, maximum_amount: 99999999, financial_year: '2025-26', remarks: 'SE can sanction 2 Lakhs and above' },
  ];

  for (const dop of dopEntries) {
    await prisma.delegationOfPower.create({ data: dop }).catch(() => {});
  }

  console.log('Delegation of Power seeded.');
  console.log('\nDefault login credentials:');
  console.log('ADMIN: admin@jvvnl.com / Admin@123');
  console.log('SE:   se@jvvnl.com / Admin@123');
  console.log('EE:   ee@jvvnl.com / Admin@123');
  console.log('AO:   ao@jvvnl.com / Admin@123');
  console.log('AE:   ae@jvvnl.com / Admin@123');
  console.log('ACOS: acos@jvvnl.com / Admin@123');
  console.log('JE:   je@jvvnl.com / Admin@123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
