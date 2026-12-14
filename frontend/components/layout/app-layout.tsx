'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { MobileNav } from './mobile-nav';
import { cn } from '@/lib/utils';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Restore user's collapse preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('sunsethr_sidebar_collapsed');
    if (saved !== null) {
      setIsCollapsed(saved === 'true');
    }
  }, []);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sunsethr_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Login shows a clean page without the app chrome.
  const isAuthPage = pathname === '/login';

  // Form screens get a sticky save bar instead of the bottom bar, so the
  // buttons never cover the fields.
  const isFormPage =
    pathname === '/employees/new' ||
    /^\/employees\/[^/]+\/edit$/.test(pathname) ||
    pathname === '/separations/new' ||
    pathname === '/change-password';

  const showMobileNav = !isAuthPage && !isFormPage;

  if (isAuthPage) {
    return <main className="min-h-screen bg-gray-50">{children}</main>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex print:block print:min-h-0">
      {/* Sidebar */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200 ease-in-out print:pl-0 print:block',
          isCollapsed ? 'lg:pl-16' : 'lg:pl-64',
        )}
      >
        <Topbar onMenuClick={() => setMobileMenuOpen(true)} />

        <main
          className={cn(
            'flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto',
            showMobileNav && 'pb-24 lg:pb-8',
            isFormPage && 'pb-28 lg:pb-8',
          )}
        >
          {children}
        </main>
      </div>

      {showMobileNav && <MobileNav onMoreClick={() => setMobileMenuOpen(true)} />}
    </div>
  );
}
