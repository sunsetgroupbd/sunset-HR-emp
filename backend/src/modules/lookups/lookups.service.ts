import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDepartmentDto, UpdateDepartmentDto } from './dto/department.dto';
import { CreateDesignationDto, UpdateDesignationDto } from './dto/designation.dto';
import { CreateReasonCategoryDto, UpdateReasonCategoryDto } from './dto/reason-category.dto';

@Injectable()
export class LookupsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  // ================= DEPARTMENTS =================
  async getDepartments() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createDepartment(dto: CreateDepartmentDto, userId?: string) {
    const existing = await this.prisma.department.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Department '${dto.name}' already exists`);
    }

    const dept = await this.prisma.department.create({
      data: {
        name: dto.name,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      entity: 'Department',
      entityId: dept.id,
      afterJson: dept,
    });

    return dept;
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto, userId?: string) {
    const existing = await this.prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Department not found`);
    }

    if (dto.name && dto.name !== existing.name) {
      const nameExists = await this.prisma.department.findUnique({ where: { name: dto.name } });
      if (nameExists) {
        throw new ConflictException(`Department '${dto.name}' already exists`);
      }
    }

    const updated = await this.prisma.department.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      entity: 'Department',
      entityId: updated.id,
      beforeJson: existing,
      afterJson: updated,
    });

    return updated;
  }

  async deleteDepartment(id: string, userId?: string) {
    const existing = await this.prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Department not found`);
    }

    const [employees, jobTitles, users, salaryRecords] = await Promise.all([
      this.prisma.employee.count({ where: { departmentId: id } }),
      this.prisma.designation.count({ where: { departmentId: id } }),
      this.prisma.user.count({ where: { departmentId: id } }),
      this.prisma.salaryHistory.count({ where: { departmentId: id } }),
    ]);

    const usedBy: string[] = [];
    if (employees > 0) usedBy.push(`${employees} employee(s)`);
    if (jobTitles > 0) usedBy.push(`${jobTitles} job title(s)`);
    if (users > 0) usedBy.push(`${users} user account(s)`);
    if (salaryRecords > 0) usedBy.push(`${salaryRecords} salary record(s)`);

    if (usedBy.length > 0) {
      throw new ConflictException(
        `This department is still used by ${usedBy.join(', ')}. Hide it instead of deleting.`,
      );
    }

    await this.prisma.department.delete({ where: { id } });

    await this.auditService.log({
      userId,
      action: 'DELETE',
      entity: 'Department',
      entityId: id,
      beforeJson: existing,
    });

    return { success: true };
  }

  // ================= DESIGNATIONS =================
  async getDesignations() {
    return this.prisma.designation.findMany({
      orderBy: { name: 'asc' },
      include: {
        department: {
          select: { id: true, name: true },
        },
      },
    });
  }

  async createDesignation(dto: CreateDesignationDto, userId?: string) {
    const existing = await this.prisma.designation.findFirst({
      where: {
        name: dto.name,
        departmentId: dto.departmentId || null,
      },
    });
    if (existing) {
      throw new ConflictException(`Job title '${dto.name}' already exists in this department`);
    }

    const designation = await this.prisma.designation.create({
      data: {
        name: dto.name,
        departmentId: dto.departmentId || null,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
      include: {
        department: { select: { id: true, name: true } },
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      entity: 'Designation',
      entityId: designation.id,
      afterJson: designation,
    });

    return designation;
  }

  async updateDesignation(id: string, dto: UpdateDesignationDto, userId?: string) {
    const existing = await this.prisma.designation.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Job title not found`);
    }

    const targetDeptId = dto.departmentId !== undefined ? dto.departmentId : existing.departmentId;
    const targetName = dto.name !== undefined ? dto.name : existing.name;

    if (targetName !== existing.name || targetDeptId !== existing.departmentId) {
      const duplicate = await this.prisma.designation.findFirst({
        where: {
          name: targetName,
          departmentId: targetDeptId || null,
          id: { not: id },
        },
      });
      if (duplicate) {
        throw new ConflictException(`Job title '${targetName}' already exists in this department`);
      }
    }

    const updated = await this.prisma.designation.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.departmentId !== undefined && { departmentId: dto.departmentId }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      include: {
        department: { select: { id: true, name: true } },
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      entity: 'Designation',
      entityId: updated.id,
      beforeJson: existing,
      afterJson: updated,
    });

    return updated;
  }

  async deleteDesignation(id: string, userId?: string) {
    const existing = await this.prisma.designation.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Job title not found`);
    }

    const [employees, salaryRecords] = await Promise.all([
      this.prisma.employee.count({ where: { designationId: id } }),
      this.prisma.salaryHistory.count({ where: { designationId: id } }),
    ]);

    const usedBy: string[] = [];
    if (employees > 0) usedBy.push(`${employees} employee(s)`);
    if (salaryRecords > 0) usedBy.push(`${salaryRecords} salary record(s)`);

    if (usedBy.length > 0) {
      throw new ConflictException(
        `This job title is still used by ${usedBy.join(', ')}. Hide it instead of deleting.`,
      );
    }

    await this.prisma.designation.delete({ where: { id } });

    await this.auditService.log({
      userId,
      action: 'DELETE',
      entity: 'Designation',
      entityId: id,
      beforeJson: existing,
    });

    return { success: true };
  }

  // ================= REASON CATEGORIES =================
  async getReasonCategories() {
    return this.prisma.reasonCategory.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createReasonCategory(dto: CreateReasonCategoryDto, userId?: string) {
    const existing = await this.prisma.reasonCategory.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Exit reason '${dto.name}' already exists`);
    }

    const category = await this.prisma.reasonCategory.create({
      data: {
        name: dto.name,
        isVoluntary: dto.isVoluntary !== undefined ? dto.isVoluntary : true,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      entity: 'ReasonCategory',
      entityId: category.id,
      afterJson: category,
    });

    return category;
  }

  async updateReasonCategory(id: string, dto: UpdateReasonCategoryDto, userId?: string) {
    const existing = await this.prisma.reasonCategory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Exit reason not found`);
    }

    if (dto.name && dto.name !== existing.name) {
      const nameExists = await this.prisma.reasonCategory.findUnique({ where: { name: dto.name } });
      if (nameExists) {
        throw new ConflictException(`Exit reason '${dto.name}' already exists`);
      }
    }

    const updated = await this.prisma.reasonCategory.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.isVoluntary !== undefined && { isVoluntary: dto.isVoluntary }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      entity: 'ReasonCategory',
      entityId: updated.id,
      beforeJson: existing,
      afterJson: updated,
    });

    return updated;
  }

  async deleteReasonCategory(id: string, userId?: string) {
    const existing = await this.prisma.reasonCategory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Exit reason not found`);
    }

    const exitRecords = await this.prisma.separation.count({
      where: { reasonCategoryId: id },
    });

    if (exitRecords > 0) {
      throw new ConflictException(
        `This exit reason is still used by ${exitRecords} exit record(s). Hide it instead of deleting.`,
      );
    }

    await this.prisma.reasonCategory.delete({ where: { id } });

    await this.auditService.log({
      userId,
      action: 'DELETE',
      entity: 'ReasonCategory',
      entityId: id,
      beforeJson: existing,
    });

    return { success: true };
  }
}
