import React from 'react';
import { formatDateDisplay } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface DateTextProps {
  date?: string | Date | null;
  className?: string;
}

export function DateText({ date, className }: DateTextProps) {
  const str = typeof date === 'string' ? date : date ? date.toISOString() : null;
  return <span className={cn('text-gray-700 whitespace-nowrap', className)}>{formatDateDisplay(str)}</span>;
}
