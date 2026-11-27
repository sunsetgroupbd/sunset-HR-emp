import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format raw decimal string as BDT currency with thousand separators
 * e.g. "45000.00" -> "45,000.00 BDT"
 * Does not do float math.
 */
export function formatMoneyBDT(amount?: string | null): string {
  if (!amount || amount === 'undefined' || amount === 'null') {
    return '—';
  }

  const parts = amount.split('.');
  const integerPart = parts[0] || '0';
  const decimalPart = parts[1] !== undefined ? `.${parts[1].padEnd(2, '0').slice(0, 2)}` : '.00';

  // Format integer with commas
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${formattedInteger}${decimalPart} BDT`;
}

/**
 * Format ISO or YYYY-MM-DD date string as DD/MM/YYYY for user display
 */
export function formatDateDisplay(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d}/${m}/${y}`;
  }
  return dateStr;
}

/**
 * Helper to ensure a date is in YYYY-MM-DD format for inputs/APIs
 */
export function toInputDate(date?: Date | string | null): string {
  if (!date) return '';
  if (typeof date === 'string') return date.slice(0, 10);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Format total days into a human-friendly duration:
 * e.g., 584 days -> "1 yr 7 mos" (or "1 yr 7 mos 9 days")
 * e.g., 45 days -> "1 mo 15 days"
 * e.g., 18 days -> "18 days"
 */
export function formatDurationDays(days?: number | null): string {
  if (days === undefined || days === null || days < 0) {
    return '—';
  }
  if (days === 0) {
    return '0 days';
  }

  const years = Math.floor(days / 365);
  const remainingDaysAfterYears = days % 365;
  const months = Math.floor(remainingDaysAfterYears / 30);
  const remainingDays = remainingDaysAfterYears % 30;

  const parts: string[] = [];
  if (years > 0) {
    parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
  }
  if (months > 0) {
    parts.push(`${months} ${months === 1 ? 'mo' : 'mos'}`);
  }
  if (remainingDays > 0 && years === 0) {
    // Only show remaining days if under a year or when no months/years
    parts.push(`${remainingDays} ${remainingDays === 1 ? 'day' : 'days'}`);
  }

  return parts.length > 0 ? parts.join(' ') : `${days} days`;
}

/**
 * Compute days between two YYYY-MM-DD date strings
 */
export function computeDaysDifference(startDateStr?: string, endDateStr?: string): number {
  if (!startDateStr || !endDateStr) return 0;
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  const diffTime = end.getTime() - start.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}
