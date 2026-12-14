import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DashboardQueryDto, UpcomingQueryDto } from './dto/dashboard-query.dto';
import { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { calculateDaysBetween } from '../../common/utils/date.util';
import { Prisma } from '@prisma/client';
import { EmployeeStatus } from '../../common/enums';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  private resolveFilters(query: DashboardQueryDto, user: CurrentUserPayload) {
    let departmentId = query.departmentId;
    if (user.role === 'MANAGER') {
      if (!user.departmentId) {
        throw new ForbiddenException('You are not assigned to a department');
      }
      departmentId = user.departmentId;
    }

    const year = query.year;
    const month = year ? query.month : undefined; // 1 to 12 or undefined

    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (year) {
      if (month) {
        startDate = new Date(Date.UTC(year, month - 1, 1));
        const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
        endDate = new Date(Date.UTC(year, month - 1, lastDay, 23, 59, 59));
      } else {
        startDate = new Date(Date.UTC(year, 0, 1));
        endDate = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
      }
    }

    return { departmentId, year, month, startDate, endDate };
  }

  async getSummary(query: DashboardQueryDto, user: CurrentUserPayload) {
    const { departmentId, startDate, endDate } = this.resolveFilters(query, user);

    const baseWhere: Prisma.EmployeeWhereInput = {};
    if (departmentId) baseWhere.departmentId = departmentId;

    // 1. Total ever hired (all employees created or joining up to now/period in this scope)
    const totalEverHired = await this.prisma.employee.count({
      where: baseWhere,
    });

    // 2. Active headcount currently
    const activeEmployees = await this.prisma.employee.findMany({
      where: {
        ...baseWhere,
        status: EmployeeStatus.ACTIVE,
      },
      select: {
        currentSalary: true,
      },
    });
    const activeHeadcount = activeEmployees.length;

    // Calculate monthly payroll (Decimal sum to string)
    const totalPayrollDecimal = activeEmployees.reduce(
      (sum, emp) => sum.add(emp.currentSalary),
      new Prisma.Decimal(0),
    );
    const monthlyPayroll = totalPayrollDecimal.toFixed(2);

    // 3. Hired in period
    const hiredInPeriod = await this.prisma.employee.count({
      where: {
        ...baseWhere,
        ...(startDate && endDate
          ? {
              joiningDate: {
                gte: startDate,
                lte: endDate,
              },
            }
          : {}),
      },
    });

    // 4. Resigned in period
    const separationWhere: Prisma.SeparationWhereInput = {
      cancelledAt: null,
      ...(startDate && endDate
        ? {
            resignationDate: {
              gte: startDate,
              lte: endDate,
            },
          }
        : {}),
      ...(departmentId ? { employee: { departmentId } } : {}),
    };
    const resignedInPeriod = await this.prisma.separation.count({
      where: separationWhere,
    });

    // 5. Attrition Rate formula:
    let attritionNum = 0;
    if (startDate && endDate) {
      // Opening headcount: joined before startDate, and (still active or resigned after startDate)
      const openingSeparationCount = await this.prisma.separation.count({
        where: {
          cancelledAt: null,
          resignationDate: { lt: startDate },
          ...(departmentId ? { employee: { departmentId } } : {}),
        },
      });
      const joinedBeforeStart = await this.prisma.employee.count({
        where: {
          ...baseWhere,
          joiningDate: { lt: startDate },
        },
      });
      const openingHeadcount = Math.max(0, joinedBeforeStart - openingSeparationCount);

      // Closing headcount: joined <= endDate, and (still active or resigned > endDate)
      const closingSeparationCount = await this.prisma.separation.count({
        where: {
          cancelledAt: null,
          resignationDate: { lte: endDate },
          ...(departmentId ? { employee: { departmentId } } : {}),
        },
      });
      const joinedBeforeEnd = await this.prisma.employee.count({
        where: {
          ...baseWhere,
          joiningDate: { lte: endDate },
        },
      });
      const closingHeadcount = Math.max(0, joinedBeforeEnd - closingSeparationCount);

      const avgHeadcount = (openingHeadcount + closingHeadcount) / 2;
      attritionNum = avgHeadcount > 0 ? (resignedInPeriod / avgHeadcount) * 100 : 0;
    } else {
      // Cumulative attrition across all years
      attritionNum = totalEverHired > 0 ? (resignedInPeriod / totalEverHired) * 100 : 0;
    }
    const attritionRate = `${attritionNum.toFixed(2)}%`;

    return {
      totalEverHired,
      activeHeadcount,
      resignedInPeriod,
      hiredInPeriod,
      attritionRate,
      monthlyPayroll,
    };
  }

  async getMonthly(query: DashboardQueryDto, user: CurrentUserPayload) {
    const { departmentId, year } = this.resolveFilters(query, user);

    if (!year) {
      // All Years: aggregate hired & resigned by year
      const [employees, separations] = await Promise.all([
        this.prisma.employee.findMany({
          where: departmentId ? { departmentId } : {},
          select: { joiningDate: true },
        }),
        this.prisma.separation.findMany({
          where: {
            cancelledAt: null,
            ...(departmentId ? { employee: { departmentId } } : {}),
          },
          select: { resignationDate: true },
        }),
      ]);

      const yearMap = new Map<number, { hired: number; resigned: number }>();
      for (const emp of employees) {
        const y = emp.joiningDate.getUTCFullYear();
        const entry = yearMap.get(y) || { hired: 0, resigned: 0 };
        entry.hired += 1;
        yearMap.set(y, entry);
      }
      for (const sep of separations) {
        if (!sep.resignationDate) continue;
        const y = sep.resignationDate.getUTCFullYear();
        const entry = yearMap.get(y) || { hired: 0, resigned: 0 };
        entry.resigned += 1;
        yearMap.set(y, entry);
      }

      return Array.from(yearMap.entries())
        .sort(([a], [b]) => a - b)
        .map(([y, counts]) => ({
          month: String(y),
          hired: counts.hired,
          resigned: counts.resigned,
        }));
    }

    const results: Array<{ month: string; hired: number; resigned: number }> = [];

    for (let m = 1; m <= 12; m++) {
      const monthStr = `${year}-${String(m).padStart(2, '0')}`;
      const startDate = new Date(Date.UTC(year, m - 1, 1));
      const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
      const endDate = new Date(Date.UTC(year, m - 1, lastDay, 23, 59, 59));

      const [hired, resigned] = await Promise.all([
        this.prisma.employee.count({
          where: {
            joiningDate: { gte: startDate, lte: endDate },
            ...(departmentId ? { departmentId } : {}),
          },
        }),
        this.prisma.separation.count({
          where: {
            cancelledAt: null,
            resignationDate: { gte: startDate, lte: endDate },
            ...(departmentId ? { employee: { departmentId } } : {}),
          },
        }),
      ]);

      results.push({ month: monthStr, hired, resigned });
    }

    return results;
  }

  async getByDepartment(query: DashboardQueryDto, user: CurrentUserPayload) {
    const { startDate, endDate } = this.resolveFilters(query, user);
    const departments = await this.prisma.department.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });

    const results = await Promise.all(
      departments.map(async (dept) => {
        if (user.role === 'MANAGER' && user.departmentId !== dept.id) {
          return null;
        }

        const [headcount, hired, resigned] = await Promise.all([
          this.prisma.employee.count({
            where: { departmentId: dept.id, status: EmployeeStatus.ACTIVE },
          }),
          this.prisma.employee.count({
            where: {
              departmentId: dept.id,
              ...(startDate && endDate ? { joiningDate: { gte: startDate, lte: endDate } } : {}),
            },
          }),
          this.prisma.separation.count({
            where: {
              cancelledAt: null,
              ...(startDate && endDate ? { resignationDate: { gte: startDate, lte: endDate } } : {}),
              employee: { departmentId: dept.id },
            },
          }),
        ]);

        const avg = headcount > 0 ? headcount : 1;
        const attritionNum = (resigned / avg) * 100;

        return {
          departmentId: dept.id,
          name: dept.name,
          headcount,
          hired,
          resigned,
          attritionRate: `${attritionNum.toFixed(2)}%`,
        };
      }),
    );

    return results.filter(Boolean);
  }

  async getByReason(query: DashboardQueryDto, user: CurrentUserPayload) {
    const { departmentId, startDate, endDate } = this.resolveFilters(query, user);
    const categories = await this.prisma.reasonCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });

    const results = await Promise.all(
      categories.map(async (cat) => {
        const count = await this.prisma.separation.count({
          where: {
            cancelledAt: null,
            reasonCategoryId: cat.id,
            ...(startDate && endDate ? { resignationDate: { gte: startDate, lte: endDate } } : {}),
            ...(departmentId ? { employee: { departmentId } } : {}),
          },
        });
        return {
          reasonCategoryId: cat.id,
          name: cat.name,
          isVoluntary: cat.isVoluntary,
          count,
        };
      }),
    );

    return results;
  }

  async getByDesignation(query: DashboardQueryDto, user: CurrentUserPayload) {
    const { departmentId, startDate, endDate } = this.resolveFilters(query, user);
    const designations = await this.prisma.designation.findMany({
      where: {
        isActive: true,
        ...(departmentId ? { departmentId } : {}),
      },
      orderBy: { name: 'asc' },
    });

    const results = await Promise.all(
      designations.map(async (desig) => {
        const resigned = await this.prisma.separation.count({
          where: {
            cancelledAt: null,
            ...(startDate && endDate ? { resignationDate: { gte: startDate, lte: endDate } } : {}),
            employee: { designationId: desig.id },
          },
        });
        return {
          designationId: desig.id,
          name: desig.name,
          resigned,
        };
      }),
    );

    return results;
  }

  async getByTenure(query: DashboardQueryDto, user: CurrentUserPayload) {
    const { departmentId } = this.resolveFilters(query, user);
    const employees = await this.prisma.employee.findMany({
      where: {
        status: EmployeeStatus.ACTIVE,
        ...(departmentId ? { departmentId } : {}),
      },
      select: { joiningDate: true },
    });

    const buckets = {
      '0-6m': 0,
      '6-12m': 0,
      '1-3y': 0,
      '3y+': 0,
    };

    const now = new Date();

    for (const emp of employees) {
      const days = calculateDaysBetween(emp.joiningDate, now);
      const months = days / 30.4375;

      if (months < 6) {
        buckets['0-6m']++;
      } else if (months < 12) {
        buckets['6-12m']++;
      } else if (months < 36) {
        buckets['1-3y']++;
      } else {
        buckets['3y+']++;
      }
    }

    return Object.entries(buckets).map(([bucket, count]) => ({ bucket, count }));
  }

  async getUpcoming(query: UpcomingQueryDto, user: CurrentUserPayload) {
    const days = query.days || 30;
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const limitDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);

    const where: Prisma.EmployeeWhereInput = {
      status: EmployeeStatus.ACTIVE,
      ...(user.role === 'MANAGER' && user.departmentId ? { departmentId: user.departmentId } : {}),
    };

    const [probation, contract] = await Promise.all([
      this.prisma.employee.findMany({
        where: {
          ...where,
          probationEndDate: {
            gte: today,
            lte: limitDate,
          },
        },
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, name: true } },
        },
        orderBy: { probationEndDate: 'asc' },
      }),
      this.prisma.employee.findMany({
        where: {
          ...where,
          contractEndDate: {
            gte: today,
            lte: limitDate,
          },
        },
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, name: true } },
        },
        orderBy: { contractEndDate: 'asc' },
      }),
    ]);

    return { probation, contract };
  }
}
