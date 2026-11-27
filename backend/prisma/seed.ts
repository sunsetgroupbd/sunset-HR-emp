import { PrismaClient } from '@prisma/client';
import { UserRole, EmploymentType, EmployeeStatus } from '../src/common/enums';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Database Seeding ---');

  // 1. Initial Admin User
  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || 'admin@sunsethr.com').toLowerCase().trim();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || 'AdminPassword123!';
  const adminName = process.env.INITIAL_ADMIN_NAME || 'System Administrator';

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  let adminUser = existingAdmin;
  if (!existingAdmin) {
    const passwordHash = await argon2.hash(adminPassword);
    adminUser = await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
      },
    });
    console.log(`Created default ADMIN user: ${adminEmail}`);
  } else {
    console.log(`Default ADMIN user already exists: ${adminEmail}`);
  }

  // 2. Reason Categories Seed
  const reasonCategories = [
    { name: 'Better salary', isVoluntary: true },
    { name: 'Career growth', isVoluntary: true },
    { name: 'Higher study', isVoluntary: true },
    { name: 'Personal/family', isVoluntary: true },
    { name: 'Relocation', isVoluntary: true },
    { name: 'Health', isVoluntary: true },
    { name: 'Work environment/behaviour', isVoluntary: true },
    { name: 'Performance', isVoluntary: false },
    { name: 'Misconduct/termination', isVoluntary: false },
    { name: 'Contract ended', isVoluntary: false },
    { name: 'Retirement', isVoluntary: true },
    { name: 'Absconding', isVoluntary: false },
    { name: 'Other', isVoluntary: true },
  ];

  for (const cat of reasonCategories) {
    await prisma.reasonCategory.upsert({
      where: { name: cat.name },
      update: { isVoluntary: cat.isVoluntary, isActive: true },
      create: { name: cat.name, isVoluntary: cat.isVoluntary, isActive: true },
    });
  }
  console.log(`Seeded ${reasonCategories.length} Reason Categories`);

  // 3. Departments & Designations Seed
  const deptData = [
    {
      name: 'Human Resources',
      designations: ['HR Executive', 'Senior HR Specialist', 'HR Manager', 'Head of HR'],
    },
    {
      name: 'Engineering',
      designations: ['Junior Software Engineer', 'Software Engineer', 'Senior Software Engineer', 'Tech Lead', 'Engineering Manager'],
    },
    {
      name: 'Finance & Accounts',
      designations: ['Accountant', 'Senior Accountant', 'Finance Officer', 'Finance Manager'],
    },
    {
      name: 'Marketing & Sales',
      designations: ['Marketing Specialist', 'Sales Representative', 'Key Account Manager', 'Marketing Director'],
    },
    {
      name: 'Operations',
      designations: ['Operations Associate', 'Operations Lead', 'Operations Manager'],
    },
  ];

  for (const d of deptData) {
    const dept = await prisma.department.upsert({
      where: { name: d.name },
      update: { isActive: true },
      create: { name: d.name, isActive: true },
    });

    for (const desigName of d.designations) {
      await prisma.designation.upsert({
        where: {
          name_departmentId: {
            name: desigName,
            departmentId: dept.id,
          },
        },
        update: { isActive: true },
        create: {
          name: desigName,
          departmentId: dept.id,
          isActive: true,
        },
      });
    }
  }
  console.log('Seeded Departments and Designations');

  // 4. Optional Demo Data
  if (process.env.SEED_DEMO_DATA === 'true') {
    console.log('Seeding demo users and employees...');

    const engDept = await prisma.department.findUnique({ where: { name: 'Engineering' } });
    const hrDept = await prisma.department.findUnique({ where: { name: 'Human Resources' } });
    const engDesig = await prisma.designation.findFirst({ where: { departmentId: engDept?.id } });

    // Create Manager user
    const managerEmail = 'manager@sunsethr.com';
    const managerUser = await prisma.user.upsert({
      where: { email: managerEmail },
      update: {},
      create: {
        name: 'Alice Manager',
        email: managerEmail,
        passwordHash: await argon2.hash('ManagerPass123!'),
        role: UserRole.MANAGER,
        departmentId: engDept?.id,
        isActive: true,
      },
    });

    // Create HR user
    const hrUserEmail = 'hr@sunsethr.com';
    await prisma.user.upsert({
      where: { email: hrUserEmail },
      update: {},
      create: {
        name: 'Bob HR',
        email: hrUserEmail,
        passwordHash: await argon2.hash('HrPassword123!'),
        role: UserRole.HR,
        departmentId: hrDept?.id,
        isActive: true,
      },
    });

    // Create Viewer user
    const viewerEmail = 'viewer@sunsethr.com';
    await prisma.user.upsert({
      where: { email: viewerEmail },
      update: {},
      create: {
        name: 'Victor Viewer',
        email: viewerEmail,
        passwordHash: await argon2.hash('ViewerPass123!'),
        role: UserRole.VIEWER,
        isActive: true,
      },
    });

    // Create Demo Employees if none exist
    const empCount = await prisma.employee.count();
    if (empCount === 0 && engDept && engDesig && adminUser) {
      const emp1 = await prisma.employee.create({
        data: {
          employeeCode: 'EMP-0001',
          fullName: 'John Senior Dev',
          phone: '+8801711111111',
          email: 'john.dev@sunsethr.com',
          nid: '19901234567890123',
          departmentId: engDept.id,
          designationId: engDesig.id,
          employmentType: EmploymentType.PERMANENT,
          recruitmentDate: new Date(Date.UTC(2025, 0, 10)),
          joiningDate: new Date(Date.UTC(2025, 1, 1)),
          currentSalary: '85000.00',
          bankName: 'Eastern Bank PLC',
          bankAccountNo: '1029384756',
          status: EmployeeStatus.ACTIVE,
          createdById: adminUser.id,
        },
      });

      await prisma.salaryHistory.create({
        data: {
          employeeId: emp1.id,
          effectiveDate: new Date(Date.UTC(2025, 1, 1)),
          salary: emp1.currentSalary,
          designationId: engDesig.id,
          departmentId: engDept.id,
          changeType: 'JOINING',
          remarks: 'Initial joining salary',
        },
      });

      console.log('Seeded initial demo employee EMP-0001');
    }
  }

  console.log('--- Database Seeding Complete ---');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
