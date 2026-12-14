import React from 'react';
import { cn } from '@/lib/utils';
import { friendlyLabel } from '@/lib/labels';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const s = status.toUpperCase();

  let colorClasses = 'bg-gray-100 text-gray-700 border-gray-200';

  if (s === 'ACTIVE' || s === 'DONE' || s === 'PERMANENT') {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (s === 'RESIGNED' || s === 'RETIREMENT' || s === 'OTHER') {
    colorClasses = 'bg-gray-100 text-gray-600 border-gray-200';
  } else if (
    s === 'PROBATION' ||
    s === 'PENDING' ||
    s === 'IN_PROGRESS' ||
    s === 'WARNING'
  ) {
    colorClasses = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (s === 'TERMINATION' || s === 'ABSCONDING' || s === 'DEATH') {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border',
        colorClasses,
        className,
      )}
    >
      {friendlyLabel(status)}
    </span>
  );
}
