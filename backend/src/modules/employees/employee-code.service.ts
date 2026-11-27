import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class EmployeeCodeService {
  constructor(private prisma: PrismaService) {}

  /**
   * Generates the next sequential employeeCode e.g. EMP-0001
   * If existing codes in database have higher numbers (e.g. from imports),
   * advances the sequence past the maximum existing number.
   */
  async getNextCode(tx?: Prisma.TransactionClient): Promise<string> {
    const client = tx || this.prisma;

    // Fetch or create sequence record
    let seq = await client.employeeCodeSequence.findUnique({
      where: { id: 1 },
    });

    if (!seq) {
      seq = await client.employeeCodeSequence.create({
        data: { id: 1, lastNumber: 0 },
      });
    }

    // Check maximum numeric suffix currently in employees table
    const latestEmp = await client.employee.findFirst({
      orderBy: { employeeCode: 'desc' },
      select: { employeeCode: true },
    });

    let maxFromDb = 0;
    if (latestEmp?.employeeCode) {
      const match = latestEmp.employeeCode.match(/EMP-(\d+)/i);
      if (match) {
        maxFromDb = parseInt(match[1], 10);
      }
    }

    const currentBase = Math.max(seq.lastNumber, maxFromDb);
    const nextNumber = currentBase + 1;

    await client.employeeCodeSequence.update({
      where: { id: 1 },
      data: { lastNumber: nextNumber },
    });

    return `EMP-${String(nextNumber).padStart(4, '0')}`;
  }

  /**
   * Update the sequence to ensure it stays ahead of any imported codes
   */
  async syncSequenceWithCode(code: string, tx?: Prisma.TransactionClient) {
    const match = code.match(/EMP-(\d+)/i);
    if (!match) return;

    const num = parseInt(match[1], 10);
    const client = tx || this.prisma;

    let seq = await client.employeeCodeSequence.findUnique({ where: { id: 1 } });
    if (!seq) {
      await client.employeeCodeSequence.create({
        data: { id: 1, lastNumber: num },
      });
    } else if (seq.lastNumber < num) {
      await client.employeeCodeSequence.update({
        where: { id: 1 },
        data: { lastNumber: num },
      });
    }
  }
}
