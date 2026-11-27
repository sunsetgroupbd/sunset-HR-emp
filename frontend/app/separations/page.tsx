'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import {
  Separation,
  Department,
  ReasonCategory,
  PaginatedResponse,
  SeparationType,
} from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { MoneyText } from '@/components/ui/money-text';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/auth-context';
import { formatDurationDays } from '@/lib/utils';
import {
  Search,
  Plus,
  Download,
  ChevronLeft,
  ChevronRight,
  UserX,
} from 'lucide-react';

export default function SeparationsListPage() {
  const { hasRole, isRestricted } = useAuth();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [reasonCategoryId, setReasonCategoryId] = useState('');
  const [separationType, setSeparationType] = useState<SeparationType | ''>('');

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  const { data: reasonCategories = [] } = useQuery<ReasonCategory[]>({
    queryKey: ['reason-categories'],
    queryFn: () => apiFetch('/reason-categories'),
  });

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (q) params.set('q', q);
  if (departmentId) params.set('departmentId', departmentId);
  if (reasonCategoryId) params.set('reasonCategoryId', reasonCategoryId);
  if (separationType) params.set('separationType', separationType);

  const { data: res, isLoading } = useQuery<PaginatedResponse<Separation>>({
    queryKey: ['separations', page, pageSize, q, departmentId, reasonCategoryId, separationType],
    queryFn: () => apiFetch(`/separations?${params.toString()}`),
  });

  const separations = res?.data || [];
  const total = res?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize) || 1;

  const handleExport = () => {
    const exportUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4050'}/exports/separations?${params.toString()}`;
    window.open(exportUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Separations"
        description="Records of employee exits, notice periods served, and reason analytics."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-gray-300 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-gray-500" />
              Export XLSX
            </button>
            {hasRole('ADMIN', 'HR') && (
              <Link
                href="/separations/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-xs font-medium text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Record Separation
              </Link>
            )}
          </div>
        }
      />

      {/* Filter and Search */}
      <div className="bg-white rounded-md border border-gray-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search code, name, detail..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>

          <select
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 truncate"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={reasonCategoryId}
            onChange={(e) => {
              setReasonCategoryId(e.target.value);
              setPage(1);
            }}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 truncate"
          >
            <option value="">All Reason Categories</option>
            {reasonCategories.map((rc) => (
              <option key={rc.id} value={rc.id}>
                {rc.name}
              </option>
            ))}
          </select>

          <select
            value={separationType}
            onChange={(e) => {
              setSeparationType(e.target.value as any);
              setPage(1);
            }}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            <option value="">All Types</option>
            <option value="RESIGNATION">RESIGNATION</option>
            <option value="TERMINATION">TERMINATION</option>
            <option value="CONTRACT_END">CONTRACT_END</option>
            <option value="RETIREMENT">RETIREMENT</option>
            <option value="ABSCONDING">ABSCONDING</option>
          </select>
        </div>
      </div>

      {/* Separations Table */}
      <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="py-3 px-3 w-12 text-center text-gray-400 font-semibold select-none">
                  SL
                </th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Resignation Date</th>
                <th className="py-3 px-4">Last Working Date</th>
                <th className="py-3 px-4">Notice Days</th>
                <th className="py-3 px-4">Service Days</th>
                <th className="py-3 px-4">Type & Reason</th>
                <th className="py-3 px-4">Clearance</th>
                {!isRestricted && <th className="py-3 px-4">Settlement</th>}
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {separations.map((sep, index) => {
                const slNo = (page - 1) * pageSize + index + 1;
                return (
                  <tr key={sep.id} className="hover:bg-gray-50/75 transition-colors">
                    <td className="py-3 px-3 text-center font-mono text-gray-400 font-medium">
                      {slNo}
                    </td>
                    <td className="py-3 px-4">
                    <Link
                      href={`/employees/${sep.employeeId}`}
                      className="font-medium text-gray-900 hover:text-indigo-600 block"
                    >
                      {sep.employee?.fullName}
                    </Link>
                    <span className="text-[11px] font-mono text-gray-400">
                      {sep.employee?.employeeCode} • {sep.employee?.department?.name}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {sep.serviceDays < 0 ? (
                      <span className="text-gray-400 italic">Not Recorded</span>
                    ) : (
                      <DateText date={sep.resignationDate} />
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {sep.serviceDays < 0 ? (
                      <span className="text-gray-400 italic">Not Recorded</span>
                    ) : (
                      <DateText date={sep.lastWorkingDate} />
                    )}
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-900">
                    {sep.noticeDays < 0 ? <span className="text-gray-400 font-normal">—</span> : `${sep.noticeDays} days`}
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-900">
                    {sep.serviceDays < 0 ? (
                      <span className="text-gray-400 font-normal">—</span>
                    ) : (
                      <div>
                        <div>{sep.serviceDays} days</div>
                        <div className="text-[11px] font-normal text-gray-500">
                          {formatDurationDays(sep.serviceDays)}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-800">{sep.reasonCategory?.name}</div>
                    <div className="text-[11px] text-gray-400">{sep.separationType}</div>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={sep.clearanceStatus} />
                  </td>
                  {!isRestricted && (
                    <td className="py-3 px-4">
                      <MoneyText amount={sep.finalSettlementAmount} />
                    </td>
                  )}
                  <td className="py-3 px-4 text-right">
                    <Link
                      href={`/employees/${sep.employeeId}`}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Profile
                    </Link>
                  </td>
                </tr>
              );
            })}

              {separations.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={isRestricted ? 8 : 9} className="py-12">
                    <EmptyState
                      title="No separation records"
                      description="No employee resignations match the selected filter criteria."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-3 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 bg-gray-50/50">
          <div>
            Showing{' '}
            <span className="font-semibold text-gray-900">
              {total > 0 ? (page - 1) * pageSize + 1 : 0}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-gray-900">
              {Math.min(page * pageSize, total)}
            </span>{' '}
            of <span className="font-semibold text-gray-900">{total}</span> records
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages}
              className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
