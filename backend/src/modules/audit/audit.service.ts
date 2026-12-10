import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

export interface CreateAuditLogParams {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  beforeJson?: any;
  afterJson?: any;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(params: CreateAuditLogParams, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    
    // SQLite stores JSON as string; PostgreSQL stores as Json.
    // Converting object to JSON string ensures cross-database compatibility.
    // Returns undefined (column left NULL) instead of null, which Prisma's Json? type rejects.
    const serializeJson = (val: any): string | undefined => {
      if (val === undefined || val === null) return undefined;
      if (typeof val === 'string') return val;
      return JSON.stringify(val);
    };

    return client.auditLog.create({
      data: {
        userId: params.userId || null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId || null,
        beforeJson: serializeJson(params.beforeJson),
        afterJson: serializeJson(params.afterJson),
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });
  }

  async findMany(query: {
    userId?: string;
    entity?: string;
    action?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 20;
    const skip = (page - 1) * pageSize;

    const where: Prisma.AuditLogWhereInput = {};
    if (query.userId) where.userId = query.userId;
    if (query.entity) where.entity = { contains: query.entity };
    if (query.action) where.action = { contains: query.action };
    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to) where.createdAt.lte = new Date(query.to);
    }

    const [total, data] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true },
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
}
