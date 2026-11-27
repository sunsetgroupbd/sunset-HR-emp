import React from 'react';
import { formatMoneyBDT } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface MoneyTextProps {
  amount?: string | null;
  className?: string;
  fallback?: string;
}

export function MoneyText({ amount, className, fallback = '—' }: MoneyTextProps) {
  if (!amount) {
    return <span className={cn('text-gray-400', className)}>{fallback}</span>;
  }

  return <span className={cn('font-medium text-gray-900', className)}>{formatMoneyBDT(amount)}</span>;
}
