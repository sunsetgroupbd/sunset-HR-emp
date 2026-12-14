'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  UserX,
  FileSpreadsheet,
  FileBarChart,
  Settings,
  Shield,
  Layers,
  FileText,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { cn } from '@/lib/utils';
import { friendlyLabel } from '@/lib/labels';
import { StatusBadge } from '@/components/ui/status-badge';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  isOpen,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, hasRole } = useAuth();

  const navItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Employees', href: '/employees', icon: Users },
    { label: 'Exits', href: '/separations', icon: UserX },
    ...(hasRole('ADMIN', 'HR')
      ? [{ label: 'Import Excel', href: '/imports', icon: FileSpreadsheet }]
      : []),
    { label: 'Reports', href: '/reports', icon: FileBarChart },
  ];

  const adminItems = [
    { label: 'Users', href: '/admin/users', icon: Shield },
    { label: 'Manage Lists', href: '/admin/lookups', icon: Layers },
    { label: 'Activity Log', href: '/admin/audit-log', icon: FileText },
  ];

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/' || pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-white border-r border-gray-200 flex flex-col transition-all duration-200 ease-in-out',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isCollapsed ? 'lg:w-16 w-64' : 'w-64',
        )}
      >
        {/* Brand Header */}
        <div className={cn(
          'h-16 flex items-center border-b border-gray-200 px-4 transition-all duration-200',
          isCollapsed ? 'justify-center' : 'justify-between px-5',
        )}>
          <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-md bg-white border border-gray-200 shrink-0 flex items-center justify-center p-0.5 shadow-xs overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="SunsetHR Logo"
                className="w-full h-full object-contain"
              />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <span className="font-semibold text-gray-900 text-base leading-none block truncate">
                  SunsetHR
                </span>
                <span className="text-[10px] text-gray-400 font-medium tracking-wider uppercase truncate">
                  Employee Records
                </span>
              </div>
            )}
          </Link>

          {/* Desktop Collapse Toggle */}
          {!isCollapsed && onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Minimize Sidebar"
              className="hidden lg:flex p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Floating Expand Toggle when Collapsed */}
        {isCollapsed && onToggleCollapse && (
          <div className="hidden lg:flex justify-center py-2 border-b border-gray-100">
            <button
              onClick={onToggleCollapse}
              title="Expand Sidebar"
              className="p-1.5 rounded-md text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-2 py-4 space-y-6">
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-2">
                Main Menu
              </p>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    isCollapsed ? 'justify-center px-2' : '',
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0',
                      active ? 'text-indigo-600' : 'text-gray-400',
                    )}
                  />
                  {!isCollapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </div>

          {/* Admin Navigation (ADMIN only) */}
          {hasRole('ADMIN') && (
            <div className="space-y-1 pt-2 border-t border-gray-100">
              {!isCollapsed && (
                <p className="px-3 text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-2">
                  Administration
                </p>
              )}
              {adminItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isCollapsed ? 'justify-center px-2' : '',
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0',
                        active ? 'text-indigo-600' : 'text-gray-400',
                      )}
                    />
                    {!isCollapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* User Footer Card */}
        {user && (
          <div className="p-3 border-t border-gray-200 bg-gray-50">
            <div className={cn('flex items-center gap-3', isCollapsed ? 'justify-center' : '')}>
              <div
                title={isCollapsed ? `${user.name} (${friendlyLabel(user.role)})` : undefined}
                className="w-8 h-8 shrink-0 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-medium text-xs"
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-gray-900 truncate">
                    {user.name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <StatusBadge status={user.role} className="text-[10px] py-0 px-1.5" />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
