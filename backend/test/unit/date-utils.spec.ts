import { calculateDaysBetween, parseDateOnly, formatDateOnly } from '../../src/common/utils/date.util';

describe('Date Utilities Unit Tests', () => {
  it('should parse YYYY-MM-DD correctly', () => {
    const d = parseDateOnly('2026-06-15');
    expect(d).not.toBeNull();
    expect(formatDateOnly(d)).toBe('2026-06-15');
  });

  it('should parse DD/MM/YYYY correctly', () => {
    const d = parseDateOnly('15/06/2026');
    expect(d).not.toBeNull();
    expect(formatDateOnly(d)).toBe('2026-06-15');
  });

  it('should correctly calculate notice days between resignation and last working date', () => {
    const resignationDate = '2026-06-01';
    const lastWorkingDate = '2026-06-30';
    const noticeDays = calculateDaysBetween(resignationDate, lastWorkingDate);
    expect(noticeDays).toBe(29);
  });

  it('should correctly calculate service days between joining and last working date', () => {
    const joiningDate = '2025-01-01';
    const lastWorkingDate = '2026-01-01';
    const serviceDays = calculateDaysBetween(joiningDate, lastWorkingDate);
    expect(serviceDays).toBe(365);
  });

  it('should return 0 when start and end dates are identical', () => {
    const d = '2026-05-10';
    expect(calculateDaysBetween(d, d)).toBe(0);
  });
});
