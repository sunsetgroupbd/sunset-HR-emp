import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { QueryEmployeeDto } from '../employees/dto/query-employee.dto';
import { QuerySeparationDto } from '../separations/dto/query-separation.dto';
import { formatDateOnly } from '../../common/utils/date.util';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { EmployeeStatus } from '../../common/enums';

@Injectable()
export class ExportsService {
  constructor(private prisma: PrismaService) {}

  async exportEmployees(query: QueryEmployeeDto, user: CurrentUserPayload, res: Response) {
    const isRestricted = user.role === 'MANAGER' || user.role === 'VIEWER';
    const where: Prisma.EmployeeWhereInput = {};

    if (user.role === 'MANAGER') {
      if (!user.departmentId) throw new ForbiddenException('You are not assigned to a department');
      where.departmentId = user.departmentId;
    } else if (query.departmentId) {
      where.departmentId = query.departmentId;
    }

    if (query.designationId) where.designationId = query.designationId;
    if (query.status) where.status = query.status;
    if (query.employmentType) where.employmentType = query.employmentType;

    const employees = await this.prisma.employee.findMany({
      where,
      orderBy: { employeeCode: 'asc' },
      include: {
        department: { select: { name: true } },
        designation: { select: { name: true } },
      },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Employees');

    const columns: Partial<ExcelJS.Column>[] = [
      { header: 'Employee Code', key: 'employeeCode', width: 16 },
      { header: 'Full Name', key: 'fullName', width: 25 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 18 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Designation', key: 'designation', width: 22 },
      { header: 'Employment Type', key: 'employmentType', width: 18 },
      { header: 'Joining Date', key: 'joiningDate', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
    ];

    if (!isRestricted) {
      columns.push(
        { header: 'NID', key: 'nid', width: 18 },
        { header: 'Current Salary', key: 'currentSalary', width: 16 },
        { header: 'Bank Name', key: 'bankName', width: 18 },
        { header: 'Bank Account No', key: 'bankAccountNo', width: 20 },
      );
    }

    sheet.columns = columns;

    for (const emp of employees) {
      const rowData: Record<string, any> = {
        employeeCode: emp.employeeCode,
        fullName: emp.fullName,
        email: emp.email,
        phone: emp.phone,
        department: emp.department?.name || '',
        designation: emp.designation?.name || '',
        employmentType: emp.employmentType,
        joiningDate: formatDateOnly(emp.joiningDate),
        status: emp.status,
      };

      if (!isRestricted) {
        rowData.nid = emp.nid || '';
        rowData.currentSalary = emp.currentSalary.toFixed(2);
        rowData.bankName = emp.bankName || '';
        rowData.bankAccountNo = emp.bankAccountNo || '';
      }

      sheet.addRow(rowData);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=employees_export.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  }

  async exportSeparations(query: QuerySeparationDto, user: CurrentUserPayload, res: Response) {
    const isRestricted = user.role === 'MANAGER' || user.role === 'VIEWER';
    const where: Prisma.SeparationWhereInput = { cancelledAt: null };

    if (user.role === 'MANAGER') {
      if (!user.departmentId) throw new ForbiddenException('You are not assigned to a department');
      where.employee = { departmentId: user.departmentId };
    } else if (query.departmentId) {
      where.employee = { departmentId: query.departmentId };
    }

    if (query.reasonCategoryId) where.reasonCategoryId = query.reasonCategoryId;
    if (query.separationType) where.separationType = query.separationType;

    const separations = await this.prisma.separation.findMany({
      where,
      orderBy: { resignationDate: 'desc' },
      include: {
        employee: {
          select: {
            employeeCode: true,
            fullName: true,
            department: { select: { name: true } },
            designation: { select: { name: true } },
          },
        },
        reasonCategory: { select: { name: true } },
      },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Separations');

    const columns: Partial<ExcelJS.Column>[] = [
      { header: 'Employee Code', key: 'employeeCode', width: 16 },
      { header: 'Full Name', key: 'fullName', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Designation', key: 'designation', width: 22 },
      { header: 'Resignation Date', key: 'resignationDate', width: 16 },
      { header: 'Last Working Date', key: 'lastWorkingDate', width: 16 },
      { header: 'Notice Days', key: 'noticeDays', width: 14 },
      { header: 'Service Days', key: 'serviceDays', width: 14 },
      { header: 'Separation Type', key: 'separationType', width: 18 },
      { header: 'Reason Category', key: 'reasonCategory', width: 22 },
      { header: 'Reason Detail', key: 'reasonDetail', width: 30 },
      { header: 'Clearance Status', key: 'clearanceStatus', width: 16 },
      { header: 'Rehire Eligible', key: 'rehireEligible', width: 14 },
    ];

    if (!isRestricted) {
      columns.push(
        { header: 'Final Settlement', key: 'finalSettlementAmount', width: 18 },
        { header: 'Settlement Date', key: 'settlementDate', width: 16 },
      );
    }

    sheet.columns = columns;

    for (const sep of separations) {
      const rowData: Record<string, any> = {
        employeeCode: sep.employee.employeeCode,
        fullName: sep.employee.fullName,
        department: sep.employee.department?.name || '',
        designation: sep.employee.designation?.name || '',
        resignationDate: formatDateOnly(sep.resignationDate),
        lastWorkingDate: formatDateOnly(sep.lastWorkingDate),
        noticeDays: sep.noticeDays,
        serviceDays: sep.serviceDays,
        separationType: sep.separationType,
        reasonCategory: sep.reasonCategory.name,
        reasonDetail: sep.reasonDetail || '',
        clearanceStatus: sep.clearanceStatus,
        rehireEligible: sep.rehireEligible ? 'Yes' : 'No',
      };

      if (!isRestricted) {
        rowData.finalSettlementAmount = sep.finalSettlementAmount ? sep.finalSettlementAmount.toFixed(2) : '';
        rowData.settlementDate = formatDateOnly(sep.settlementDate) || '';
      }

      sheet.addRow(rowData);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=separations_export.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  }

  async exportHeadcountByMonth(yearInput: number | undefined, user: CurrentUserPayload, res: Response) {
    const year = yearInput || new Date().getUTCFullYear();
    const whereDept: Prisma.EmployeeWhereInput = {};

    if (user.role === 'MANAGER') {
      if (!user.departmentId) throw new ForbiddenException('You are not assigned to a department');
      whereDept.departmentId = user.departmentId;
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`Headcount ${year}`);
    sheet.columns = [
      { header: 'Month', key: 'month', width: 15 },
      { header: 'Hired in Month', key: 'hired', width: 18 },
      { header: 'Resigned in Month', key: 'resigned', width: 20 },
      { header: 'Active Headcount (End)', key: 'headcount', width: 24 },
    ];

    for (let m = 1; m <= 12; m++) {
      const monthStr = `${year}-${String(m).padStart(2, '0')}`;
      const start = new Date(Date.UTC(year, m - 1, 1));
      const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
      const end = new Date(Date.UTC(year, m - 1, lastDay, 23, 59, 59));

      const [hired, resigned, headcount] = await Promise.all([
        this.prisma.employee.count({
          where: {
            ...whereDept,
            joiningDate: { gte: start, lte: end },
          },
        }),
        this.prisma.separation.count({
          where: {
            cancelledAt: null,
            resignationDate: { gte: start, lte: end },
            ...(user.role === 'MANAGER' && user.departmentId ? { employee: { departmentId: user.departmentId } } : {}),
          },
        }),
        this.prisma.employee.count({
          where: {
            ...whereDept,
            joiningDate: { lte: end },
            OR: [
              { status: EmployeeStatus.ACTIVE },
              {
                separation: {
                  resignationDate: { gt: end },
                },
              },
            ],
          },
        }),
      ]);

      sheet.addRow({
        month: monthStr,
        hired,
        resigned,
        headcount,
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=headcount_by_month_${year}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  }
}
