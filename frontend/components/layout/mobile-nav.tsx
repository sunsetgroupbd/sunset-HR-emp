'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Plus,
  UserMinus,
  Menu,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileNavProps {
  onMoreClick: () => void;
}

/**
 * App-style bottom bar for phones. Gives HR one-tap access to the screens they
 * use most and a big "Add" button in the middle.
 */
export function MobileNav({ onMoreClick }: MobileNavProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/' || pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  const tabClass = (active: boolean) =>
    cn(
      'flex flex-col items-center justify-center gap-1 h-full text-[10px] font-medium transition-colors',
      active ? 'text-indigo-600' : 'text-gray-500 active:text-gray-700',
    );

  const Tab = ({
    href,
    label,
    icon: Icon,
  }: {
    href: string;
    label: string;
    icon: LucideIcon;
  }) => (
    <Link href={href} className={tabClass(isActive(href))}>
      <Icon className="w-5 h-5" strokeWidth={isActive(href) ? 2.4 : 1.9} />
      <span>{label}</span>
    </Link>
  );

  return (
    <nav
      className="lg:hidden print:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200 pb-[env(safe-area-inset-bottom)]"
      aria-label="Main navigation"
    >
      <div className="grid grid-cols-5 h-16">
        <Tab href="/dashboard" label="Home" icon={LayoutDashboard} />
        <Tab href="/employees" label="Employees" icon={Users} />

        {/* Center add button */}
        <div className="flex items-center justify-center">
          <Link
            href="/employees/new"
            aria-label="Add employee"
            className="-mt-7 flex items-center justify-center w-14 h-14 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 active:scale-95 transition-transform"
          >
            <Plus className="w-7 h-7" />
          </Link>
        </div>

        <Tab href="/separations" label="Exits" icon={UserMinus} />

        <button type="button" onClick={onMoreClick} className={tabClass(false)}>
          <Menu className="w-5 h-5" strokeWidth={1.9} />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
