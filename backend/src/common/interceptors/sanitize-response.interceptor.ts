import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { formatDateOnly } from '../utils/date.util';

const SENSITIVE_FIELDS = new Set([
  'salary',
  'currentSalary',
  'nid',
  'bankName',
  'bankAccountNo',
  'finalSettlementAmount',
  'monthlyPayroll',
]);

@Injectable()
export class SanitizeResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const userRole = request.user?.role;
    const isRestricted = userRole === 'MANAGER' || userRole === 'VIEWER';

    return next.handle().pipe(
      map((data) => this.transform(data, isRestricted)),
    );
  }

  private transform(data: any, isRestricted: boolean): any {
    if (data === null || data === undefined) {
      return data;
    }

    if (data instanceof Date) {
      return formatDateOnly(data);
    }

    // Check if it's Prisma Decimal or an object with s, e, d (Decimal.js) or toFixed
    if (typeof data === 'object' && typeof data.toFixed === 'function') {
      return data.toFixed(2);
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.transform(item, isRestricted));
    }

    if (typeof data === 'object') {
      // Buffer / Stream / File skip
      if (Buffer.isBuffer(data) || typeof data.pipe === 'function') {
        return data;
      }

      const transformed: Record<string, any> = {};
      for (const [key, value] of Object.entries(data)) {
        // If restricted role and field is sensitive, omit it completely
        if (isRestricted && (SENSITIVE_FIELDS.has(key) || key.startsWith('bank'))) {
          continue;
        }

        // Format date fields ending in Date
        if (value instanceof Date) {
          transformed[key] = formatDateOnly(value);
        } else if (value !== null && typeof value === 'object' && typeof (value as any).toFixed === 'function') {
          transformed[key] = (value as any).toFixed(2);
        } else {
          transformed[key] = this.transform(value, isRestricted);
        }
      }
      return transformed;
    }

    return data;
  }
}
