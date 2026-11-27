import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmployeeCodeService } from '../employees/employee-code.service';
import { CommitImportDto, ImportCommitMode } from './dto/import.dto';
import { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { parseDateOnly, calculateDaysBetween } from '../../common/utils/date.util';
import * as ExcelJS from 'exceljs';
import { parse as csvParse } from 'csv-parse/sync';
import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { EmployeeStatus, EmploymentType, SeparationType } from '../../common/enums';

export interface RowError {
  row: number;
  column: string;
  message: string;
}

@Injectable()
export class ImportsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private employeeCodeService: EmployeeCodeService,
  ) {}

  async generateTemplate(type: string, res: Response) {
    const workbook = new ExcelJS.Workbook();

    if (type === 'employees') {
      const sheet = workbook.addWorksheet('Employees');
      sheet.columns = [
        { header: 'Employee Code', key: 'employeeCode', width: 15 },
        { header: 'Full Name', key: 'fullName', width: 25 },
        { header: 'Phone', key: 'phone', width: 18 },
        { header: 'Email', key: 'email', width: 25 },
        { header: 'NID', key: 'nid', width: 18 },
        { header: 'Department', key: 'department', width: 20 },
        { header: 'Designation', key: 'designation', width: 20 },
        { header: 'Employment Type', key: 'employmentType', width: 18 },
        { header: 'Recruitment Date', key: 'recruitmentDate', width: 18 },
        { header: 'Joining Date', key: 'joiningDate', width: 18 },
        { header: 'Salary', key: 'currentSalary', width: 15 },
        { header: 'Grade', key: 'grade', width: 12 },
        { header: 'Bank Name', key: 'bankName', width: 18 },
        { header: 'Bank Account No', key: 'bankAccountNo', width: 20 },
      ];

      sheet.addRow({
        employeeCode: 'EMP-0001',
        fullName: 'Jane Doe',
        phone: '+8801700000000',
        email: 'jane.doe@example.com',
        nid: '1234567890123',
        department: 'Engineering',
        designation: 'Software Engineer',
        employmentType: 'PERMANENT',
        recruitmentDate: '2026-01-01',
        joiningDate: '2026-01-15',
        currentSalary: '65000.00',
        grade: 'L3',
        bankName: 'City Bank',
        bankAccountNo: '11022334455',
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=employees_template.xlsx');
      await workbook.xlsx.write(res);
      res.end();
      return;
    } else if (type === 'separations') {
      const sheet = workbook.addWorksheet('Separations');
      sheet.columns = [
        { header: 'Employee Code', key: 'employeeCode', width: 15 },
        { header: 'Resignation Date', key: 'resignationDate', width: 18 },
        { header: 'Last Working Date', key: 'lastWorkingDate', width: 18 },
        { header: 'Separation Type', key: 'separationType', width: 18 },
        { header: 'Reason Category', key: 'reasonCategory', width: 22 },
        { header: 'Reason Detail', key: 'reasonDetail', width: 30 },
        { header: 'Rehire Eligible', key: 'rehireEligible', width: 15 },
        { header: 'Final Settlement Amount', key: 'finalSettlementAmount', width: 22 },
        { header: 'Settlement Date', key: 'settlementDate', width: 18 },
        { header: 'Remarks', key: 'remarks', width: 25 },
      ];

      sheet.addRow({
        employeeCode: 'EMP-0001',
        resignationDate: '2026-06-01',
        lastWorkingDate: '2026-06-30',
        separationType: 'RESIGNATION',
        reasonCategory: 'Career growth',
        reasonDetail: 'Accepted higher position elsewhere',
        rehireEligible: 'true',
        finalSettlementAmount: '45000.00',
        settlementDate: '2026-07-05',
        remarks: 'Clearance completed',
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=separations_template.xlsx');
      await workbook.xlsx.write(res);
      res.end();
      return;
    }

    throw new BadRequestException(`Unknown template type: ${type}`);
  }

  async preview(type: string, file: Express.Multer.File, user: CurrentUserPayload) {
    if (!file || !file.buffer) {
      throw new BadRequestException('No file uploaded or file is empty');
    }

    const isCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');

    const headers: Record<number, string> = {};
    const rows: Array<{ rowNumber: number; data: Record<string, any> }> = [];

    if (isCsv) {
      // Clean UTF-8 BOM if present
      let fileContent = file.buffer.toString('utf-8');
      if (fileContent.charCodeAt(0) === 0xfeff) {
        fileContent = fileContent.substring(1);
      }

      const records: any[] = csvParse(fileContent, {
        columns: false,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      });

      if (!records || records.length === 0) {
        throw new BadRequestException('CSV file has no data');
      }

      const firstRow = records[0] as string[];
      firstRow.forEach((colName, idx) => {
        headers[idx + 1] = (colName || '').trim();
      });

      for (let i = 1; i < records.length; i++) {
        const rowData: Record<string, any> = {};
        const row = records[i] as string[];
        row.forEach((cellVal, colIdx) => {
          const header = headers[colIdx + 1];
          if (header) {
            rowData[header] = cellVal;
          }
        });
        rows.push({ rowNumber: i + 1, data: rowData });
      }
    } else {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(file.buffer as any);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) {
        throw new BadRequestException('Excel workbook has no sheets');
      }

      const firstRow = worksheet.getRow(1);
      firstRow.eachCell((cell, colNumber) => {
        const val = cell.value ? cell.value.toString().trim() : '';
        headers[colNumber] = val;
      });

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return; // skip header
        const rowData: Record<string, any> = {};
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          const header = headers[colNumber];
          if (header) {
            rowData[header] = cell.value;
          }
        });
        rows.push({ rowNumber, data: rowData });
      });
    }

    // Validate rows
    const errors: RowError[] = [];
    let validRows = 0;

    const lookups = await this.loadLookupMaps();

    for (const r of rows) {
      const rowErrors = this.validateRow(type, r.data, r.rowNumber, lookups);
      if (rowErrors.length > 0) {
        errors.push(...rowErrors);
      } else {
        validRows++;
      }
    }

    const batch = await this.prisma.importBatch.create({
      data: {
        type: type.toUpperCase() as any,
        status: 'PREVIEW',
        totalRows: rows.length,
        validRows,
        invalidRows: rows.length - validRows,
        mapping: JSON.stringify(headers),
        errors: JSON.stringify(errors),
        rawRows: JSON.stringify(rows),
        createdById: user.id,
      },
    });

    return {
      batchId: batch.id,
      mapping: headers,
      totalRows: rows.length,
      validRows,
      errors,
    };
  }

  async commit(batchId: string, dto: CommitImportDto, user: CurrentUserPayload) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Import batch with id ${batchId} not found`);
    }

    if (batch.status === 'COMMITTED') {
      throw new BadRequestException('This batch has already been committed');
    }

    const rows = (typeof batch.rawRows === 'string' ? JSON.parse(batch.rawRows) : batch.rawRows) as Array<{ rowNumber: number; data: Record<string, any> }>;
    const errors = (typeof batch.errors === 'string' ? JSON.parse(batch.errors) : batch.errors) as RowError[];

    if (dto.mode === ImportCommitMode.ALL_OR_NOTHING && errors && errors.length > 0) {
      throw new BadRequestException(
        `Cannot commit in ALL_OR_NOTHING mode because there are ${errors.length} validation errors`,
      );
    }

    const isEmployees = batch.type === 'EMPLOYEES';
    const lookups = await this.loadLookupMaps();

    let committedCount = 0;

    if (dto.mode === ImportCommitMode.ALL_OR_NOTHING) {
      await this.prisma.$transaction(async (tx) => {
        for (const r of rows) {
          if (isEmployees) {
            await this.importEmployeeRow(r.data, tx, user, lookups);
          } else {
            await this.importSeparationRow(r.data, tx, user, lookups);
          }
          committedCount++;
        }

        await tx.importBatch.update({
          where: { id: batchId },
          data: { status: 'COMMITTED', committedAt: new Date(), mode: dto.mode },
        });
      });
    } else {
      // VALID_ONLY: import only valid rows
      const invalidRowNumbers = new Set(errors.map((e) => e.row));

      for (const r of rows) {
        if (invalidRowNumbers.has(r.rowNumber)) {
          continue;
        }

        try {
          await this.prisma.$transaction(async (tx) => {
            if (isEmployees) {
              await this.importEmployeeRow(r.data, tx, user, lookups);
            } else {
              await this.importSeparationRow(r.data, tx, user, lookups);
            }
          });
          committedCount++;
        } catch (e: any) {
          errors.push({
            row: r.rowNumber,
            column: 'General',
            message: e.message || 'Error importing row',
          });
        }
      }

      await this.prisma.importBatch.update({
        where: { id: batchId },
        data: {
          status: 'COMMITTED',
          committedAt: new Date(),
          mode: dto.mode,
          errors: errors as any,
          validRows: committedCount,
        },
      });
    }

    await this.auditService.log({
      userId: user.id,
      action: 'COMMIT_IMPORT',
      entity: 'ImportBatch',
      entityId: batchId,
      afterJson: { committedCount, mode: dto.mode },
    });

    return {
      message: `Successfully committed ${committedCount} rows`,
      committedCount,
      mode: dto.mode,
    };
  }

  async exportErrors(batchId: string, res: Response) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Import batch with id ${batchId} not found`);
    }

    const errors: RowError[] = typeof batch.errors === 'string' ? JSON.parse(batch.errors) : ((batch.errors as any) || []);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Import Errors');
    sheet.columns = [
      { header: 'Row', key: 'row', width: 10 },
      { header: 'Column', key: 'column', width: 25 },
      { header: 'Error Message', key: 'message', width: 45 },
    ];

    for (const err of errors) {
      sheet.addRow({
        row: err.row,
        column: err.column,
        message: err.message,
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=import_errors_${batchId}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  }

  private async loadLookupMaps() {
    const [departments, designations, reasonCategories] = await Promise.all([
      this.prisma.department.findMany(),
      this.prisma.designation.findMany(),
      this.prisma.reasonCategory.findMany(),
    ]);

    const deptMap = new Map<string, string>(); // name -> id
    departments.forEach((d) => deptMap.set(d.name.toLowerCase().trim(), d.id));

    const desigMap = new Map<string, string>(); // name -> id
    designations.forEach((d) => desigMap.set(d.name.toLowerCase().trim(), d.id));

    const reasonMap = new Map<string, string>(); // name -> id
    reasonCategories.forEach((r) => reasonMap.set(r.name.toLowerCase().trim(), r.id));

    return { deptMap, desigMap, reasonMap };
  }

  private validateRow(
    type: string,
    data: Record<string, any>,
    rowNumber: number,
    lookups: { deptMap: Map<string, string>; desigMap: Map<string, string>; reasonMap: Map<string, string> },
  ): RowError[] {
    const errors: RowError[] = [];

    const getVal = (aliases: string[]) => {
      for (const [key, val] of Object.entries(data)) {
        const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const alias of aliases) {
          const cleanAlias = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (cleanKey === cleanAlias || cleanKey.includes(cleanAlias)) {
            return val !== null && val !== undefined ? String(val).trim() : '';
          }
        }
      }
      return '';
    };

    if (type.toLowerCase() === 'employees') {
      const fullName = getVal(['name', 'fullname', 'employeename']);
      if (!fullName) errors.push({ row: rowNumber, column: 'Full Name', message: 'Full Name is required' });

      // If joining date is missing or invalid, we allow fallback or warn
      const joining = getVal(['joining', 'joiningdate', 'joined']);
      if (joining) {
        const joinDate = parseDateOnly(joining);
        if (!joinDate) {
          errors.push({ row: rowNumber, column: 'Joining Date', message: `Invalid date format '${joining}' (expected YYYY-MM-DD)` });
        }
      }

      const salary = getVal(['salary', 'basicsalary', 'currentsalary']);
      if (salary && (isNaN(parseFloat(salary)) || parseFloat(salary) < 0)) {
        errors.push({ row: rowNumber, column: 'Salary', message: 'Salary must be a valid number' });
      }
    } else if (type.toLowerCase() === 'separations') {
      const code = getVal(['code', 'employeeid', 'employeecode']);
      if (!code) errors.push({ row: rowNumber, column: 'Employee Code', message: 'Employee Code is required' });

      const resign = getVal(['resignation', 'resignationdate', 'exitdate']);
      const resignDate = parseDateOnly(resign);
      if (!resignDate) errors.push({ row: rowNumber, column: 'Resignation Date', message: 'Valid resignation date is required' });
    }

    return errors;
  }

  private async importEmployeeRow(
    data: Record<string, any>,
    tx: Prisma.TransactionClient,
    user: CurrentUserPayload,
    lookups: { deptMap: Map<string, string>; desigMap: Map<string, string> },
  ) {
    const getVal = (aliases: string[]) => {
      for (const [key, val] of Object.entries(data)) {
        const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const alias of aliases) {
          const cleanAlias = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (cleanKey === cleanAlias || cleanKey.includes(cleanAlias)) {
            return val !== null && val !== undefined ? String(val).trim() : '';
          }
        }
      }
      return '';
    };

    let employeeCode = getVal(['employeeid', 'code', 'employeecode']);
    if (employeeCode) {
      await this.employeeCodeService.syncSequenceWithCode(employeeCode, tx);
    } else {
      employeeCode = await this.employeeCodeService.getNextCode(tx);
    }

    const fullName = getVal(['name', 'fullname', 'employeename']) || 'Unnamed Employee';
    const phone =
      getVal(['corporatemobile', 'mobile', 'phone', 'alternatemobile']) || '+8801700000000';
    const rawEmail = getVal(['email']);
    const email = rawEmail || `${employeeCode.toLowerCase()}@sunsethr.local`;
    const nid = getVal(['nid']) || null;
    
    // Auto-create department if not existing
    const rawDept = getVal(['department', 'dept']) || 'General';
    const deptKey = rawDept.toLowerCase().trim();
    let departmentId = lookups.deptMap.get(deptKey);
    if (!departmentId) {
      const d = await tx.department.upsert({
        where: { name: rawDept },
        update: {},
        create: { name: rawDept },
      });
      departmentId = d.id;
      lookups.deptMap.set(deptKey, d.id);
    }

    // Auto-create designation if not existing
    const rawDesig = getVal(['designation', 'desig', 'title']) || 'Officer';
    const desigKey = `${rawDesig.toLowerCase().trim()}__${departmentId}`;
    let designationId = lookups.desigMap.get(desigKey);
    if (!designationId) {
      const des = await tx.designation.upsert({
        where: { name_departmentId: { name: rawDesig, departmentId } },
        update: {},
        create: { name: rawDesig, departmentId },
      });
      designationId = des.id;
      lookups.desigMap.set(desigKey, des.id);
    }

    const joiningDate = parseDateOnly(getVal(['joiningdate', 'joining', 'joined'])) || new Date();
    const recruitmentDate = parseDateOnly(getVal(['recruitmentdate', 'recruitment'])) || joiningDate;
    const salaryVal = parseFloat(getVal(['salary', 'basicsalary', 'currentsalary'])) || 0;
    const currentSalary = new Prisma.Decimal(salaryVal.toFixed(2));

    // Address & Extra remarks (Blood Group, Alternate mobile, SIM info)
    const bloodGroup = getVal(['bloodgroup', 'blood']);
    const altMobile = getVal(['alternatemobile', 'altphone']);
    const remarks = getVal(['remarks', 'note']);
    const extraNotes = [
      bloodGroup ? `Blood: ${bloodGroup}` : '',
      altMobile ? `Alt Mobile: ${altMobile}` : '',
      remarks || '',
    ]
      .filter(Boolean)
      .join(' | ');

    let employmentType: EmploymentType = EmploymentType.PERMANENT;
    const rawType = getVal(['employmenttype', 'employment', 'type']).toUpperCase();
    if (Object.values(EmploymentType).includes(rawType as any)) {
      employmentType = rawType as EmploymentType;
    }

    // Check status in CSV (e.g. Active, Settled, Inactive)
    const rawStatus = getVal(['status']).toUpperCase();
    const isSeparated =
      rawStatus === 'SETTLED' ||
      rawStatus === 'INACTIVE' ||
      rawStatus === 'RESIGNED' ||
      Boolean(getVal(['exitdate']));

    const employeeStatus = isSeparated ? EmployeeStatus.RESIGNED : EmployeeStatus.ACTIVE;

    // Idempotent upsert by employeeCode
    const existing = await tx.employee.findUnique({ where: { employeeCode } });
    let empId: string;

    if (existing) {
      empId = existing.id;
      await tx.employee.update({
        where: { id: existing.id },
        data: {
          fullName,
          phone,
          address: extraNotes || existing.address,
          departmentId,
          designationId,
          currentSalary,
          status: employeeStatus,
          joiningDate,
        },
      });
    } else {
      const emp = await tx.employee.create({
        data: {
          employeeCode,
          fullName,
          phone,
          email,
          nid,
          address: extraNotes || null,
          departmentId,
          designationId,
          employmentType,
          recruitmentDate,
          joiningDate,
          currentSalary,
          status: employeeStatus,
          createdById: user.id,
        },
      });
      empId = emp.id;

      await tx.salaryHistory.create({
        data: {
          employeeId: emp.id,
          effectiveDate: joiningDate,
          salary: currentSalary,
          designationId,
          departmentId,
          changeType: 'JOINING',
          remarks: 'Imported historical record',
        },
      });
    }

    // If employee is Settled/Inactive with Exit_Date, automatically create Separation entry
    if (isSeparated) {
      const parsedExitDate = parseDateOnly(getVal(['exitdate', 'resignationdate', 'resigndate']));
      const hasActualExitDate = Boolean(parsedExitDate);
      const exitDate = parsedExitDate || joiningDate; // If no exit date, tie to joiningDate as baseline
      const existingSep = await tx.separation.findUnique({ where: { employeeId: empId } });

      if (!existingSep) {
        // Find or create default ReasonCategory
        const defaultCategory = await tx.reasonCategory.upsert({
          where: { name: 'Historical Resignation' },
          update: {},
          create: { name: 'Historical Resignation', isVoluntary: true },
        });

        // If exit date was not in the CSV, set noticeDays: -1 and serviceDays: -1 to indicate Date Not Recorded
        const noticeDays = hasActualExitDate ? 0 : -1;
        const serviceDays = hasActualExitDate ? calculateDaysBetween(joiningDate, exitDate) : -1;

        await tx.separation.create({
          data: {
            employeeId: empId,
            resignationDate: exitDate,
            lastWorkingDate: exitDate,
            separationType: rawStatus === 'SETTLED' ? 'RESIGNATION' : 'OTHER',
            reasonCategoryId: defaultCategory.id,
            reasonDetail: hasActualExitDate
              ? (extraNotes || 'Imported from historical register')
              : (extraNotes ? `${extraNotes} | [Exit Date Unrecorded]` : '[Exit Date Unrecorded in CSV]'),
            noticeDays,
            serviceDays,
            clearanceStatus: rawStatus === 'SETTLED' ? 'DONE' : 'IN_PROGRESS',
            rehireEligible: true,
          },
        });
      }
    }
  }

  private async importSeparationRow(
    data: Record<string, any>,
    tx: Prisma.TransactionClient,
    user: CurrentUserPayload,
    lookups: { reasonMap: Map<string, string> },
  ) {
    const getVal = (headerSubstring: string) => {
      for (const [key, val] of Object.entries(data)) {
        if (key.toLowerCase().includes(headerSubstring.toLowerCase())) {
          return val !== null && val !== undefined ? String(val).trim() : '';
        }
      }
      return '';
    };

    const employeeCode = getVal('code');
    const employee = await tx.employee.findUnique({
      where: { employeeCode },
      include: { separation: true },
    });

    if (!employee) {
      throw new Error(`Employee with code '${employeeCode}' not found`);
    }

    const reasonCategoryName = getVal('reason').toLowerCase();
    let reasonCategoryId = lookups.reasonMap.get(reasonCategoryName);
    if (!reasonCategoryId) {
      const rc = await tx.reasonCategory.create({ data: { name: getVal('reason') } });
      reasonCategoryId = rc.id;
      lookups.reasonMap.set(reasonCategoryName, rc.id);
    }

    const resignationDate = parseDateOnly(getVal('resignation')) || new Date();
    const lastWorkingDate = parseDateOnly(getVal('last')) || resignationDate;
    const noticeDays = calculateDaysBetween(resignationDate, lastWorkingDate);
    const serviceDays = calculateDaysBetween(employee.joiningDate, lastWorkingDate);

    const settlementVal = parseFloat(getVal('settlement'));
    const finalSettlementAmount = !isNaN(settlementVal) ? new Prisma.Decimal(settlementVal.toFixed(2)) : null;

    if (employee.separation) {
      await tx.separation.update({
        where: { id: employee.separation.id },
        data: {
          resignationDate,
          lastWorkingDate,
          reasonCategoryId,
          noticeDays,
          serviceDays,
          finalSettlementAmount,
        },
      });
    } else {
      await tx.separation.create({
        data: {
          employeeId: employee.id,
          resignationDate,
          lastWorkingDate,
          separationType: SeparationType.RESIGNATION,
          reasonCategoryId,
          noticeDays,
          serviceDays,
          finalSettlementAmount,
        },
      });
    }

    // Set employee status to RESIGNED
    await tx.employee.update({
      where: { id: employee.id },
      data: { status: EmployeeStatus.RESIGNED },
    });
  }
}
