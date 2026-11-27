import React from 'react';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function KpiCard({ label, value, subtext, icon, className }: KpiCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-md border border-gray-200 p-4 transition-colors hover:border-gray-300',
        className,
      )}
    >
      <div className="flex items-center justify-between text-gray-500 text-xs font-medium uppercase tracking-wider">
        <span>{label}</span>
        {icon && <span className="text-gray-400">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-semibold text-gray-900 tracking-tight">
        {value}
      </div>
      {subtext && <div className="mt-1 text-xs text-gray-500">{subtext}</div>}
    </div>
  );
}
