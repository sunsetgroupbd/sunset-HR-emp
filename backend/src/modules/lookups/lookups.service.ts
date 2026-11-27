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
      throw new NotFoundException(`Department with id ${id} not found`);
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
      throw new ConflictException(`Designation '${dto.name}' already exists in this department`);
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
      throw new NotFoundException(`Designation with id ${id} not found`);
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
        throw new ConflictException(`Designation '${targetName}' already exists in this department`);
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
      throw new ConflictException(`Reason category '${dto.name}' already exists`);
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
      throw new NotFoundException(`Reason category with id ${id} not found`);
    }

    if (dto.name && dto.name !== existing.name) {
      const nameExists = await this.prisma.reasonCategory.findUnique({ where: { name: dto.name } });
      if (nameExists) {
        throw new ConflictException(`Reason category '${dto.name}' already exists`);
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
}
