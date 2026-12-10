import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateSeparationDto, UpdateSeparationDto } from './dto/separation.dto';
import { QuerySeparationDto } from './dto/query-separation.dto';
import { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { parseDateOnly, calculateDaysBetween } from '../../common/utils/date.util';
import { Prisma } from '@prisma/client';
import { EmployeeStatus } from '../../common/enums';

@Injectable()
export class SeparationsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll(query: QuerySeparationDto, user: CurrentUserPayload) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 20;
    const skip = (page - 1) * pageSize;

    const where: Prisma.SeparationWhereInput = {
      cancelledAt: null, // Only active separations
    };

    if (user.role === 'MANAGER') {
      if (!user.departmentId) {
        throw new ForbiddenException('Manager is not assigned to any department');
      }
      where.employee = { departmentId: user.departmentId };
    } else if (query.departmentId) {
      where.employee = { departmentId: query.departmentId };
    }

    if (query.reasonCategoryId) where.reasonCategoryId = query.reasonCategoryId;
    if (query.separationType) where.separationType = query.separationType;

    if (query.fromDate || query.toDate) {
      const gte = query.fromDate ? parseDateOnly(query.fromDate) : undefined;
      const toParsed = query.toDate ? parseDateOnly(query.toDate) : undefined;
      const lte = toParsed
        ? new Date(Date.UTC(toParsed.getUTCFullYear(), toParsed.getUTCMonth(), toParsed.getUTCDate(), 23, 59, 59))
        : undefined;
      where.resignationDate = {
        ...(gte ? { gte } : {}),
        ...(lte ? { lte } : {}),
      };
    } else if (query.year) {
      const year = query.year;
      const monthStart = query.month ? query.month - 1 : 0;
      const monthEnd = query.month ? query.month - 1 : 11;
      const lastDay = query.month ? new Date(Date.UTC(year, query.month, 0)).getUTCDate() : 31;

      const startDate = new Date(Date.UTC(year, monthStart, 1));
      const endDate = new Date(Date.UTC(year, monthEnd, lastDay, 23, 59, 59));

      where.resignationDate = {
        gte: startDate,
        lte: endDate,
      };
    }

    if (query.q) {
      const q = query.q.trim();
      where.OR = [
        { employee: { fullName: { contains: q } } },
        { employee: { employeeCode: { contains: q } } },
        { reasonDetail: { contains: q } },
        { remarks: { contains: q } },
      ];
    }

    let orderBy: Prisma.SeparationOrderByWithRelationInput = { resignationDate: 'desc' };
    if (query.sort) {
      const [field, direction] = query.sort.split(':');
      const dir = direction?.toLowerCase() === 'asc' ? 'asc' : 'desc';
      if (field) {
        orderBy = { [field]: dir };
      }
    }

    const [total, data] = await Promise.all([
      this.prisma.separation.count({ where }),
      this.prisma.separation.findMany({
        where,
        skip,
        take: pageSize,
        orderBy,
        include: {
          reasonCategory: { select: { id: true, name: true, isVoluntary: true } },
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              phone: true,
              email: true,
              departmentId: true,
              designationId: true,
              joiningDate: true,
              currentSalary: true,
              department: { select: { id: true, name: true } },
              designation: { select: { id: true, name: true } },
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
    const separation = await this.prisma.separation.findUnique({
      where: { id },
      include: {
        reasonCategory: { select: { id: true, name: true, isVoluntary: true } },
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            phone: true,
            email: true,
            departmentId: true,
            designationId: true,
            joiningDate: true,
            currentSalary: true,
            department: { select: { id: true, name: true } },
            designation: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!separation || separation.cancelledAt) {
      throw new NotFoundException(`Separation with id ${id} not found`);
    }

    if (user.role === 'MANAGER' && separation.employee.departmentId !== user.departmentId) {
      throw new ForbiddenException('Access denied: You can only view separations in your department');
    }

    return separation;
  }

  async create(dto: CreateSeparationDto, user: CurrentUserPayload) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: dto.employeeId },
      include: { separation: true },
    });

    if (!employee) {
      throw new NotFoundException(`Employee with id ${dto.employeeId} not found`);
    }

    // Business rule: "A RESIGNED employee cannot get a second separation."
    if (employee.status === EmployeeStatus.RESIGNED || (employee.separation && !employee.separation.cancelledAt)) {
      throw new ConflictException('Employee has already resigned and cannot receive a second separation');
    }

    const resignationDate = parseDateOnly(dto.resignationDate);
    const lastWorkingDate = parseDateOnly(dto.lastWorkingDate);

    if (!resignationDate || !lastWorkingDate) {
      throw new BadRequestException('Invalid resignationDate or lastWorkingDate');
    }

    // Business rule: "resignationDate >= joiningDate; lastWorkingDate >= resignationDate."
    if (resignationDate < employee.joiningDate) {
      throw new BadRequestException('resignationDate cannot be before employee joiningDate');
    }

    if (lastWorkingDate < resignationDate) {
      throw new BadRequestException('lastWorkingDate cannot be before resignationDate');
    }

    // Compute noticeDays & serviceDays
    // noticeDays = lastWorkingDate - resignationDate
    // serviceDays = lastWorkingDate - joiningDate
    const noticeDays = calculateDaysBetween(resignationDate, lastWorkingDate);
    const serviceDays = calculateDaysBetween(employee.joiningDate, lastWorkingDate);

    // Business rule: "Creating a Separation sets status RESIGNED in the same transaction."
    return this.prisma.$transaction(async (tx) => {
      // Check reason category exists
      const category = await tx.reasonCategory.findUnique({
        where: { id: dto.reasonCategoryId },
      });
      if (!category) {
        throw new NotFoundException(`Reason category with id ${dto.reasonCategoryId} not found`);
      }

      // If existing cancelled separation, delete or update it, or create new
      if (employee.separation) {
        await tx.separation.delete({ where: { id: employee.separation.id } });
      }

      const finalSettlement = dto.finalSettlementAmount ? new Prisma.Decimal(parseFloat(dto.finalSettlementAmount).toFixed(2)) : null;

      const separation = await tx.separation.create({
        data: {
          employeeId: employee.id,
          resignationDate,
          lastWorkingDate,
          separationType: dto.separationType,
          reasonCategoryId: dto.reasonCategoryId,
          reasonDetail: dto.reasonDetail || null,
          noticeDays,
          serviceDays,
          rehireEligible: dto.rehireEligible !== undefined ? dto.rehireEligible : true,
          clearanceStatus: dto.clearanceStatus || 'PENDING',
          finalSettlementAmount: finalSettlement,
          settlementDate: parseDateOnly(dto.settlementDate),
          exitInterviewDone: dto.exitInterviewDone || false,
          remarks: dto.remarks || null,
        },
        include: {
          reasonCategory: { select: { id: true, name: true, isVoluntary: true } },
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              phone: true,
              email: true,
              departmentId: true,
              designationId: true,
              joiningDate: true,
              currentSalary: true,
              department: { select: { id: true, name: true } },
              designation: { select: { id: true, name: true } },
            },
          },
        },
      });

      // Update employee status to RESIGNED
      await tx.employee.update({
        where: { id: employee.id },
        data: { status: EmployeeStatus.RESIGNED },
      });

      await this.auditService.log(
        {
          userId: user.id,
          action: 'CREATE',
          entity: 'Separation',
          entityId: separation.id,
          afterJson: separation,
        },
        tx,
      );

      return separation;
    });
  }

  async update(id: string, dto: UpdateSeparationDto, user: CurrentUserPayload) {
    const existing = await this.prisma.separation.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing || existing.cancelledAt) {
      throw new NotFoundException(`Separation with id ${id} not found`);
    }

    const resignationDate = (dto.resignationDate ? parseDateOnly(dto.resignationDate) : null) ?? existing.resignationDate;
    const lastWorkingDate = (dto.lastWorkingDate ? parseDateOnly(dto.lastWorkingDate) : null) ?? existing.lastWorkingDate;

    if (resignationDate && resignationDate < existing.employee.joiningDate) {
      throw new BadRequestException('resignationDate cannot be before employee joiningDate');
    }

    if (resignationDate && lastWorkingDate && lastWorkingDate < resignationDate) {
      throw new BadRequestException('lastWorkingDate cannot be before resignationDate');
    }

    const noticeDays = (resignationDate && lastWorkingDate) ? calculateDaysBetween(resignationDate, lastWorkingDate) : existing.noticeDays;
    const serviceDays = lastWorkingDate ? calculateDaysBetween(existing.employee.joiningDate, lastWorkingDate) : existing.serviceDays;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.separation.update({
        where: { id },
        data: {
          resignationDate,
          lastWorkingDate,
          noticeDays,
          serviceDays,
          ...(dto.separationType !== undefined && { separationType: dto.separationType }),
          ...(dto.reasonCategoryId !== undefined && { reasonCategoryId: dto.reasonCategoryId }),
          ...(dto.reasonDetail !== undefined && { reasonDetail: dto.reasonDetail }),
          ...(dto.rehireEligible !== undefined && { rehireEligible: dto.rehireEligible }),
          ...(dto.clearanceStatus !== undefined && { clearanceStatus: dto.clearanceStatus }),
          ...(dto.finalSettlementAmount !== undefined && {
            finalSettlementAmount: new Prisma.Decimal(parseFloat(dto.finalSettlementAmount).toFixed(2)),
          }),
          ...(dto.settlementDate !== undefined && { settlementDate: parseDateOnly(dto.settlementDate) }),
          ...(dto.exitInterviewDone !== undefined && { exitInterviewDone: dto.exitInterviewDone }),
          ...(dto.remarks !== undefined && { remarks: dto.remarks }),
        },
        include: {
          reasonCategory: { select: { id: true, name: true, isVoluntary: true } },
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              phone: true,
              email: true,
              departmentId: true,
              designationId: true,
              joiningDate: true,
              currentSalary: true,
              department: { select: { id: true, name: true } },
              designation: { select: { id: true, name: true } },
            },
          },
        },
      });

      await this.auditService.log(
        {
          userId: user.id,
          action: 'UPDATE',
          entity: 'Separation',
          entityId: updated.id,
          beforeJson: existing,
          afterJson: updated,
        },
        tx,
      );

      return updated;
    });
  }

  async cancel(id: string, reason: string, user: CurrentUserPayload) {
    if (!reason || !reason.trim()) {
      throw new BadRequestException('Cancellation reason is required');
    }

    const separation = await this.prisma.separation.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!separation || separation.cancelledAt) {
      throw new NotFoundException(`Separation with id ${id} not found`);
    }

    // Business rule: "Deleting (cancelling) it requires a reason, sets status ACTIVE, is audited."
    // "Soft delete/deactivate only. No hard deletes of employees/separations."
    return this.prisma.$transaction(async (tx) => {
      const cancelled = await tx.separation.update({
        where: { id },
        data: {
          cancelledAt: new Date(),
          cancelReason: reason.trim(),
        },
      });

      // Reset employee back to ACTIVE
      await tx.employee.update({
        where: { id: separation.employeeId },
        data: { status: EmployeeStatus.ACTIVE },
      });

      await this.auditService.log(
        {
          userId: user.id,
          action: 'CANCEL_SEPARATION',
          entity: 'Separation',
          entityId: id,
          beforeJson: separation,
          afterJson: { cancelled, employeeStatus: EmployeeStatus.ACTIVE },
        },
        tx,
      );

      return { message: 'Separation cancelled successfully; employee restored to ACTIVE status' };
    });
  }
}
