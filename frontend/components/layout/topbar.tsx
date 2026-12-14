'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, LogOut, KeyRound, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { StatusBadge } from '@/components/ui/status-badge';
import { friendlyLabel } from '@/lib/labels';

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          aria-label="Toggle Navigation Drawer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <span className="hidden sm:inline-block text-xs font-medium text-gray-400">
          HR Records
        </span>
      </div>

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2.5 p-1.5 rounded-md hover:bg-gray-50 transition-colors text-left"
        >
          <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center font-medium text-xs">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="hidden sm:block">
            <span className="text-xs font-semibold text-gray-900 block leading-tight">
              {user?.name || 'User'}
            </span>
            <span className="text-[11px] text-gray-500 block leading-tight">
              {friendlyLabel(user?.role)}
            </span>
          </div>
        </button>

        {dropdownOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setDropdownOpen(false)}
            />
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-md border border-gray-200 shadow-sm z-50 py-1 divide-y divide-gray-100">
              <div className="px-4 py-2.5">
                <p className="text-xs font-semibold text-gray-900 truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                <div className="mt-1.5">
                  <StatusBadge status={user?.role || 'VIEWER'} className="text-[10px]" />
                </div>
              </div>

              <div className="py-1">
                <Link
                  href="/change-password"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                >
                  <KeyRound className="w-3.5 h-3.5 text-gray-400" />
                  Change Password
                </Link>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  Sign Out
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
