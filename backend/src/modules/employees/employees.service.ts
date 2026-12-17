import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmployeeCodeService } from './employee-code.service';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto/employee.dto';
import { QueryEmployeeDto } from './dto/query-employee.dto';
import { SalaryChangeDto } from './dto/salary-change.dto';
import { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { parseDateOnly, calculateDaysBetween } from '../../common/utils/date.util';
import { Prisma } from '@prisma/client';
import { EmployeeStatus } from '../../common/enums';

@Injectable()
export class EmployeesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private employeeCodeService: EmployeeCodeService,
  ) {}

  async findAll(query: QueryEmployeeDto, user: CurrentUserPayload) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 20;
    const skip = (page - 1) * pageSize;

    const where: Prisma.EmployeeWhereInput = {};

    // MANAGER role restriction: only own department
    if (user.role === 'MANAGER') {
      if (!user.departmentId) {
        throw new ForbiddenException('You are not assigned to a department');
      }
      where.departmentId = user.departmentId;
    } else if (query.departmentId) {
      where.departmentId = query.departmentId;
    }

    if (query.designationId) where.designationId = query.designationId;
    if (query.status) where.status = query.status;
    if (query.employmentType) where.employmentType = query.employmentType;

    if (query.fromDate || query.toDate) {
      const gte = query.fromDate ? parseDateOnly(query.fromDate) : undefined;
      const toParsed = query.toDate ? parseDateOnly(query.toDate) : undefined;
      const lte = toParsed
        ? new Date(Date.UTC(toParsed.getUTCFullYear(), toParsed.getUTCMonth(), toParsed.getUTCDate(), 23, 59, 59))
        : undefined;
      where.joiningDate = {
        ...(gte ? { gte } : {}),
        ...(lte ? { lte } : {}),
      };
    } else if (query.joiningYear) {
      const y = query.joiningYear;
      const monthStart = query.joiningMonth ? query.joiningMonth - 1 : 0;
      const monthEnd = query.joiningMonth ? query.joiningMonth - 1 : 11;
      const lastDay = query.joiningMonth ? new Date(Date.UTC(y, query.joiningMonth, 0)).getUTCDate() : 31;
      const startOfPeriod = new Date(Date.UTC(y, monthStart, 1));
      const endOfPeriod = new Date(Date.UTC(y, monthEnd, lastDay, 23, 59, 59));
      where.joiningDate = {
        gte: startOfPeriod,
        lte: endOfPeriod,
      };
    }

    if (query.q) {
      const q = query.q.trim();
      where.OR = [
        { fullName: { contains: q } },
        { phone: { contains: q } },
        { email: { contains: q } },
        { employeeCode: { contains: q } },
        { nid: { contains: q } },
      ];
    }

    // Sort parsing e.g. "joiningDate:desc" or "fullName:asc"
    let orderBy: Prisma.EmployeeOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sort) {
      const [field, direction] = query.sort.split(':');
      const dir = direction?.toLowerCase() === 'asc' ? 'asc' : 'desc';
      if (field) {
        orderBy = { [field]: dir };
      }
    }

    const [total, data] = await Promise.all([
      this.prisma.employee.count({ where }),
      this.prisma.employee.findMany({
        where,
        skip,
        take: pageSize,
        orderBy,
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, name: true } },
          separation: {
            select: {
              id: true,
              resignationDate: true,
              lastWorkingDate: true,
              serviceDays: true,
              separationType: true,
            },
          },
        },
      }),
    ]);

    return {
      data,
      meta: {
        page,
        pageSize,
        total,
      },
    };
  }

  async findOne(id: string, user: CurrentUserPayload) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, name: true } },
        manager: { select: { id: true, employeeCode: true, fullName: true } },
        rehireOf: { select: { id: true, employeeCode: true, fullName: true } },
      },
    });

    if (!employee) {
      throw new NotFoundException(`Employee not found`);
    }

    if (user.role === 'MANAGER' && employee.departmentId !== user.departmentId) {
      throw new ForbiddenException('You can only view employees in your own department');
    }

    return employee;
  }

  async create(dto: CreateEmployeeDto, user: CurrentUserPayload) {
    const recruitmentDate = parseDateOnly(dto.recruitmentDate);
    const joiningDate = parseDateOnly(dto.joiningDate);

    if (!joiningDate) {
      throw new BadRequestException('Please enter a valid joining date');
    }

    if (recruitmentDate && joiningDate < recruitmentDate) {
      throw new BadRequestException('The joining date cannot be before the interview date');
    }

    const salaryNumber = parseFloat(dto.currentSalary);
    if (isNaN(salaryNumber) || salaryNumber <= 0) {
      throw new BadRequestException('salary must be a positive number');
    }

    // A manually entered Employee ID must be unique
    const manualCode = dto.employeeCode?.trim() || null;
    if (manualCode) {
      const codeExists = await this.prisma.employee.findUnique({ where: { employeeCode: manualCode } });
      if (codeExists) {
        throw new ConflictException(`Employee ID '${manualCode}' is already used by ${codeExists.fullName}`);
      }
    }

    // Check unique email and nid
    const emailExists = await this.prisma.employee.findFirst({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (emailExists) {
      throw new ConflictException(`Employee with email '${dto.email}' already exists`);
    }

    if (dto.nid) {
      const nidExists = await this.prisma.employee.findUnique({
        where: { nid: dto.nid.trim() },
      });
      if (nidExists) {
        throw new ConflictException(`Employee with NID '${dto.nid}' already exists`);
      }
    }

    // Rehire validation rule:
    // "Rehire creates a NEW employee with rehireOfId; blocked if old rehireEligible=false unless ADMIN passes an override remark."
    if (dto.rehireOfId) {
      const previousEmp = await this.prisma.employee.findUnique({
        where: { id: dto.rehireOfId },
        include: { separation: true },
      });
      if (!previousEmp) {
        throw new NotFoundException('No earlier employee record was found to rehire');
      }
      if (previousEmp.separation && !previousEmp.separation.rehireEligible) {
        if (user.role !== 'ADMIN' || !dto.rehireOverrideRemark) {
          throw new BadRequestException(
            'Previous employee is marked not eligible for rehire. Admin override with a remark is required.',
          );
        }
      }
    }

    // Transaction for atomic employee + salaryHistory + audit
    return this.prisma.$transaction(async (tx) => {
      let employeeCode: string;
      if (manualCode) {
        employeeCode = manualCode;
        // Keep the auto sequence ahead of a manually entered EMP-#### code
        await this.employeeCodeService.syncSequenceWithCode(manualCode, tx);
      } else {
        employeeCode = await this.employeeCodeService.getNextCode(tx);
      }

      const employee = await tx.employee.create({
        data: {
          employeeCode,
          fullName: dto.fullName.trim(),
          phone: dto.phone.trim(),
          email: dto.email.trim().toLowerCase(),
          nid: dto.nid ? dto.nid.trim() : null,
          address: dto.address,
          emergencyContactName: dto.emergencyContactName,
          emergencyContactPhone: dto.emergencyContactPhone,
          departmentId: dto.departmentId,
          designationId: dto.designationId,
          managerId: dto.managerId || null,
          grade: dto.grade || null,
          employmentType: dto.employmentType,
          recruitmentDate,
          joiningDate,
          probationEndDate: parseDateOnly(dto.probationEndDate),
          confirmationDate: parseDateOnly(dto.confirmationDate),
          contractEndDate: parseDateOnly(dto.contractEndDate),
          currentSalary: new Prisma.Decimal(salaryNumber.toFixed(2)),
          bankName: dto.bankName || null,
          bankAccountNo: dto.bankAccountNo || null,
          status: EmployeeStatus.ACTIVE,
          rehireOfId: dto.rehireOfId || null,
          createdById: user.id,
        },
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, name: true } },
        },
      });

      // Auto-create initial JOINING salary history row
      await tx.salaryHistory.create({
        data: {
          employeeId: employee.id,
          effectiveDate: joiningDate,
          salary: employee.currentSalary,
          designationId: employee.designationId,
          departmentId: employee.departmentId,
          changeType: 'JOINING',
          remarks: dto.rehireOfId ? `Rehire joining. ${dto.rehireOverrideRemark || ''}`.trim() : 'Initial joining salary',
        },
      });

      await this.auditService.log(
        {
          userId: user.id,
          action: 'CREATE',
          entity: 'Employee',
          entityId: employee.id,
          afterJson: employee,
        },
        tx,
      );

      return employee;
    });
  }

  async update(id: string, dto: UpdateEmployeeDto, user: CurrentUserPayload) {
    const existing = await this.prisma.employee.findUnique({
      where: { id },
      include: { separation: true },
    });
    if (!existing) {
      throw new NotFoundException(`Employee not found`);
    }

    // Employee ID change: must be non-empty and not used by another employee
    const newCode = dto.employeeCode !== undefined ? dto.employeeCode.trim() : undefined;
    if (newCode !== undefined && newCode !== existing.employeeCode) {
      if (!newCode) {
        throw new BadRequestException('Employee ID cannot be empty');
      }
      const codeExists = await this.prisma.employee.findUnique({ where: { employeeCode: newCode } });
      if (codeExists && codeExists.id !== id) {
        throw new ConflictException(`Employee ID '${newCode}' is already used by ${codeExists.fullName}`);
      }
    }

    // Check unique email and nid if updated
    if (dto.email && dto.email.trim().toLowerCase() !== existing.email) {
      const emailExists = await this.prisma.employee.findFirst({
        where: { email: dto.email.trim().toLowerCase(), id: { not: id } },
      });
      if (emailExists) {
        throw new ConflictException(`Employee with email '${dto.email}' already exists`);
      }
    }

    if (dto.nid && dto.nid.trim() !== existing.nid) {
      const nidExists = await this.prisma.employee.findUnique({
        where: { nid: dto.nid.trim() },
      });
      if (nidExists && nidExists.id !== id) {
        throw new ConflictException(`Employee with NID '${dto.nid}' already exists`);
      }
    }

    const recruitmentDate = dto.recruitmentDate ? parseDateOnly(dto.recruitmentDate) : existing.recruitmentDate;
    const joiningDate = dto.joiningDate ? parseDateOnly(dto.joiningDate) : existing.joiningDate;

    if (recruitmentDate && joiningDate && joiningDate < recruitmentDate) {
      throw new BadRequestException('The joining date cannot be before the interview date');
    }

    if (dto.exitDate) {
      const parsedExit = parseDateOnly(dto.exitDate);
      if (!parsedExit) {
        throw new BadRequestException('Please enter a valid exit date');
      }
      if (joiningDate && parsedExit < joiningDate) {
        throw new BadRequestException('Exit date cannot be before joining date');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.employee.update({
        where: { id },
        data: {
          ...(newCode && newCode !== existing.employeeCode && { employeeCode: newCode }),
          ...(dto.fullName !== undefined && { fullName: dto.fullName.trim() }),
          ...(dto.phone !== undefined && { phone: dto.phone.trim() }),
          ...(dto.email !== undefined && { email: dto.email.trim().toLowerCase() }),
          ...(dto.nid !== undefined && { nid: dto.nid ? dto.nid.trim() : null }),
          ...(dto.address !== undefined && { address: dto.address }),
          ...(dto.emergencyContactName !== undefined && { emergencyContactName: dto.emergencyContactName }),
          ...(dto.emergencyContactPhone !== undefined && { emergencyContactPhone: dto.emergencyContactPhone }),
          ...(dto.departmentId !== undefined && { departmentId: dto.departmentId }),
          ...(dto.designationId !== undefined && { designationId: dto.designationId }),
          ...(dto.managerId !== undefined && { managerId: dto.managerId }),
          ...(dto.grade !== undefined && { grade: dto.grade }),
          ...(dto.employmentType !== undefined && { employmentType: dto.employmentType }),
          ...(dto.recruitmentDate !== undefined && { recruitmentDate: parseDateOnly(dto.recruitmentDate)! }),
          ...(dto.joiningDate !== undefined && { joiningDate: parseDateOnly(dto.joiningDate)! }),
          ...(dto.probationEndDate !== undefined && { probationEndDate: parseDateOnly(dto.probationEndDate) }),
          ...(dto.confirmationDate !== undefined && { confirmationDate: parseDateOnly(dto.confirmationDate) }),
          ...(dto.contractEndDate !== undefined && { contractEndDate: dto.contractEndDate ? parseDateOnly(dto.contractEndDate) : null }),
          ...(dto.currentSalary !== undefined && { currentSalary: new Prisma.Decimal(parseFloat(dto.currentSalary).toFixed(2)) }),
          ...(dto.bankName !== undefined && { bankName: dto.bankName }),
          ...(dto.bankAccountNo !== undefined && { bankAccountNo: dto.bankAccountNo }),
        },
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, name: true } },
        },
      });

      // Handle exitDate (Separation Date) update/create
      if (dto.exitDate !== undefined && dto.exitDate) {
        const exitDate = parseDateOnly(dto.exitDate)!;
        const effJoiningDate = joiningDate || existing.joiningDate;
        const serviceDays = calculateDaysBetween(effJoiningDate, exitDate);

        if (existing.separation) {
          const existingResDate = existing.separation.resignationDate || exitDate;
          const resDate = existingResDate > exitDate ? exitDate : existingResDate;
          const noticeDays = calculateDaysBetween(resDate, exitDate);
          await tx.separation.update({
            where: { id: existing.separation.id },
            data: {
              lastWorkingDate: exitDate,
              resignationDate: resDate,
              serviceDays,
              noticeDays,
            },
          });
        } else {
          let defaultCategory = await tx.reasonCategory.findFirst({
            where: { isActive: true },
          });
          if (!defaultCategory) {
            defaultCategory = await tx.reasonCategory.create({
              data: {
                name: 'Resignation',
                isVoluntary: true,
                isActive: true,
              },
            });
          }

          await tx.separation.create({
            data: {
              employeeId: id,
              resignationDate: exitDate,
              lastWorkingDate: exitDate,
              separationType: 'RESIGNATION',
              reasonCategoryId: defaultCategory.id,
              noticeDays: 0,
              serviceDays,
              rehireEligible: true,
              clearanceStatus: 'DONE',
            },
          });
        }

        // Set employee status to RESIGNED
        await tx.employee.update({
          where: { id },
          data: { status: EmployeeStatus.RESIGNED },
        });
      }

      const finalResult = (dto.exitDate !== undefined && dto.exitDate)
        ? await tx.employee.findUnique({
            where: { id },
            include: {
              department: { select: { id: true, name: true } },
              designation: { select: { id: true, name: true } },
              separation: {
                select: {
                  id: true,
                  resignationDate: true,
                  lastWorkingDate: true,
                  serviceDays: true,
                  separationType: true,
                },
              },
            },
          })
        : updated;

      await this.auditService.log(
        {
          userId: user.id,
          action: 'UPDATE',
          entity: 'Employee',
          entityId: id,
          beforeJson: existing,
          afterJson: finalResult,
        },
        tx,
      );

      return finalResult;
    });
  }

  async getSalaryHistory(employeeId: string, user: CurrentUserPayload) {
    await this.findOne(employeeId, user);

    return this.prisma.salaryHistory.findMany({
      where: { employeeId },
      orderBy: { effectiveDate: 'desc' },
      include: {
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, name: true } },
      },
    });
  }

  async addSalaryChange(employeeId: string, dto: SalaryChangeDto, user: CurrentUserPayload) {
    const employee = await this.findOne(employeeId, user);

    const effectiveDate = parseDateOnly(dto.effectiveDate);
    if (!effectiveDate) {
      throw new BadRequestException('Please enter a valid effective date');
    }

    const salaryNumber = parseFloat(dto.salary);
    if (isNaN(salaryNumber) || salaryNumber <= 0) {
      throw new BadRequestException('salary must be a positive number');
    }

    // Rule: "Salary change: effectiveDate cannot be before the latest history row."
    const latestHistory = await this.prisma.salaryHistory.findFirst({
      where: { employeeId },
      orderBy: { effectiveDate: 'desc' },
    });

    if (latestHistory && effectiveDate < latestHistory.effectiveDate) {
      throw new BadRequestException(
        `effectiveDate cannot be before the latest salary change date (${latestHistory.effectiveDate.toISOString().slice(0, 10)})`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const history = await tx.salaryHistory.create({
        data: {
          employeeId,
          effectiveDate,
          salary: new Prisma.Decimal(salaryNumber.toFixed(2)),
          designationId: dto.designationId || employee.designationId,
          departmentId: dto.departmentId || employee.departmentId,
          changeType: dto.changeType,
          remarks: dto.remarks || null,
        },
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, name: true } },
        },
      });

      // Update employee's current salary / designation / department
      await tx.employee.update({
        where: { id: employeeId },
        data: {
          currentSalary: history.salary,
          ...(dto.designationId && { designationId: dto.designationId }),
          ...(dto.departmentId && { departmentId: dto.departmentId }),
        },
      });

      await this.auditService.log(
        {
          userId: user.id,
          action: 'CREATE',
          entity: 'SalaryHistory',
          entityId: history.id,
          afterJson: history,
        },
        tx,
      );

      return history;
    });
  }

  async getEmployeeAudit(employeeId: string, user: CurrentUserPayload) {
    await this.findOne(employeeId, user);

    return this.prisma.auditLog.findMany({
      where: {
        entity: 'Employee',
        entityId: employeeId,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }
}
