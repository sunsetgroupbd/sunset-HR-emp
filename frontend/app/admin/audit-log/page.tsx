'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { AuditLogItem, PaginatedResponse } from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { friendlyLabel } from '@/lib/labels';

export default function AdminAuditLogPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (entity) params.set('entity', entity);
  if (action) params.set('action', action);

  const { data: res, isLoading } = useQuery<PaginatedResponse<AuditLogItem>>({
    queryKey: ['audit-logs', page, pageSize, entity, action],
    queryFn: () => apiFetch(`/audit-logs?${params.toString()}`),
  });

  const logs = res?.data || [];
  const total = res?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        description="A permanent, time-ordered history of every change made in the system."
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-md border border-gray-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-gray-500 mb-1">
            Record Type (Employee, Exit Record, User, etc.)
          </label>
          <input
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. Employee"
            className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 bg-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-gray-500 mb-1">
            Action (Created, Updated, Cancelled, Signed in, etc.)
          </label>
          <input
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. Created"
            className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-md border border-gray-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
            <tr>
              <th className="py-2.5 px-4">Date & Time</th>
              <th className="py-2.5 px-4">Done By</th>
              <th className="py-2.5 px-4">Record Type</th>
              <th className="py-2.5 px-4">Action</th>
              <th className="py-2.5 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50/75">
                <td className="py-2.5 px-4 font-mono text-gray-500 whitespace-nowrap">
                  <DateText date={log.createdAt} />
                </td>
                <td className="py-2.5 px-4">
                  <span className="font-semibold text-gray-900 block">
                    {log.user?.name || 'System / Guest'}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {log.user?.role || 'SYSTEM'}
                  </span>
                </td>
                <td className="py-2.5 px-4 font-medium text-gray-800">{friendlyLabel(log.entity)}</td>
                <td className="py-2.5 px-4">
                  <StatusBadge status={log.action} />
                </td>
                <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500 max-w-sm truncate">
                  {log.afterJson ? JSON.stringify(log.afterJson) : '—'}
                </td>
              </tr>
            ))}

            {logs.length === 0 && !isLoading && (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400">
                  No activity found for this search
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="p-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500 bg-gray-50/50">
          <div>
            Showing <span className="font-semibold">{total > 0 ? (page - 1) * pageSize + 1 : 0}</span> to{' '}
            <span className="font-semibold">{Math.min(page * pageSize, total)}</span> of{' '}
            <span className="font-semibold">{total}</span> events
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className="p-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages}
              className="p-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
