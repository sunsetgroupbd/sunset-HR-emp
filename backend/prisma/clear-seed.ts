import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanSeedData() {
  console.log('--- Cleaning Seed Employee & Transaction Data ---');

  // 1. Delete audit logs, import batches, separations, salary histories, and employees
  const deletedAudit = await prisma.auditLog.deleteMany({});
  console.log(`Deleted ${deletedAudit.count} audit logs.`);

  const deletedBatches = await prisma.importBatch.deleteMany({});
  console.log(`Deleted ${deletedBatches.count} import batches.`);

  const deletedSeparations = await prisma.separation.deleteMany({});
  console.log(`Deleted ${deletedSeparations.count} separations.`);

  const deletedSalary = await prisma.salaryHistory.deleteMany({});
  console.log(`Deleted ${deletedSalary.count} salary history records.`);

  const deletedEmployees = await prisma.employee.deleteMany({});
  console.log(`Deleted ${deletedEmployees.count} employees.`);

  // Reset employee code sequence counter to 0 so new ones start fresh
  const deletedSequences = await prisma.employeeCodeSequence.deleteMany({});
  console.log(`Reset employee code sequences (${deletedSequences.count} cleared).`);

  const remainingUsers = await prisma.user.count();
  const remainingDepts = await prisma.department.count();
  const remainingDesigs = await prisma.designation.count();

  console.log(`\nRemaining System Setup:`);
  console.log(`- Users: ${remainingUsers} (Admin, HR, Manager, Viewer accounts preserved)`);
  console.log(`- Departments: ${remainingDepts}`);
  console.log(`- Designations: ${remainingDesigs}`);
  console.log('\nReady for clean CSV/Excel employee import!');

  await prisma.$disconnect();
}

cleanSeedData().catch((err) => {
  console.error('Error cleaning seed data:', err);
  process.exit(1);
});
