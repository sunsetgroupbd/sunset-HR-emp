'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import {
  Separation,
  Department,
  ReasonCategory,
  PaginatedResponse,
  SeparationType,
  ClearanceStatus,
} from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { MoneyText } from '@/components/ui/money-text';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/auth-context';
import { friendlyLabel } from '@/lib/labels';
import { formatDurationDays } from '@/lib/utils';
import {
  Search,
  Plus,
  Download,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Check,
  X,
} from 'lucide-react';

export default function SeparationsListPage() {
  const { hasRole, isRestricted } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [reasonCategoryId, setReasonCategoryId] = useState('');
  const [separationType, setSeparationType] = useState<SeparationType | ''>('');

  // Super Admin Quick Edit Mode
  const [isQuickEditMode, setIsQuickEditMode] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editResignationDate, setEditResignationDate] = useState('');
  const [editLastWorkingDate, setEditLastWorkingDate] = useState('');
  const [editSeparationType, setEditSeparationType] = useState<SeparationType>('RESIGNATION');
  const [editReasonCategoryId, setEditReasonCategoryId] = useState('');
  const [editClearanceStatus, setEditClearanceStatus] = useState<ClearanceStatus>('PENDING');
  const [editSettlementAmount, setEditSettlementAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);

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

  const startQuickEdit = (sep: Separation) => {
    setEditingRowId(sep.id);
    setEditResignationDate(sep.resignationDate ? sep.resignationDate.slice(0, 10) : '');
    setEditLastWorkingDate(sep.lastWorkingDate ? sep.lastWorkingDate.slice(0, 10) : '');
    setEditSeparationType((sep.separationType as SeparationType) || 'RESIGNATION');
    setEditReasonCategoryId(
      sep.reasonCategoryId || (reasonCategories.find((rc) => rc.isActive !== false)?.id ?? ''),
    );
    setEditClearanceStatus(sep.clearanceStatus || 'PENDING');
    setEditSettlementAmount(sep.finalSettlementAmount ? String(sep.finalSettlementAmount) : '');
  };

  const cancelQuickEdit = () => {
    setEditingRowId(null);
  };

  const saveQuickEdit = async (sepId: string) => {
    setIsSaving(true);
    try {
      await apiFetch(`/separations/${sepId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          resignationDate: editResignationDate || undefined,
          lastWorkingDate: editLastWorkingDate || undefined,
          separationType: editSeparationType || undefined,
          reasonCategoryId: editReasonCategoryId || undefined,
          clearanceStatus: editClearanceStatus || undefined,
          finalSettlementAmount: editSettlementAmount !== '' ? editSettlementAmount : undefined,
        }),
      });

      queryClient.invalidateQueries({ queryKey: ['separations'] });
      setEditingRowId(null);
    } catch (err: any) {
      alert(err.message || 'Could not update this exit record');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Exits"
        description="Records of employees who left, notice served and why they left."
        actions={
          <div className="flex items-center gap-2">
            {hasRole('ADMIN') && (
              <button
                type="button"
                onClick={() => {
                  setIsQuickEditMode(!isQuickEditMode);
                  setEditingRowId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  isQuickEditMode
                    ? 'bg-amber-500 border-amber-600 text-white hover:bg-amber-600 shadow-xs'
                    : 'bg-white border-amber-300 text-amber-700 hover:bg-amber-50'
                }`}
              >
                <Edit2 className="w-3.5 h-3.5" />
                {isQuickEditMode ? 'Exit Quick Edit' : 'Super Admin Quick Edit'}
              </button>
            )}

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
                Add Exit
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
              placeholder="Search Employee ID, name, detail..."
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
            <option value="">All Exit Reasons</option>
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
            <option value="">All Exit Types</option>
            <option value="RESIGNATION">Resigned</option>
            <option value="TERMINATION">Terminated</option>
            <option value="CONTRACT_END">Contract ended</option>
            <option value="RETIREMENT">Retired</option>
            <option value="ABSCONDING">Left without notice</option>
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
                <th className="py-3 px-4">Last Working Day</th>
                <th className="py-3 px-4">Notice (days)</th>
                <th className="py-3 px-4">Time Worked (days)</th>
                <th className="py-3 px-4">Exit Type & Reason</th>
                <th className="py-3 px-4">Handover</th>
                {!isRestricted && <th className="py-3 px-4">Final Pay</th>}
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {separations.map((sep, index) => {
                const slNo = (page - 1) * pageSize + index + 1;

                if (editingRowId === sep.id) {
                  return (
                    <tr key={sep.id} className="bg-amber-50/60 transition-colors">
                      <td className="py-2.5 px-3 text-center font-mono text-gray-400 font-medium">
                        {slNo}
                      </td>
                      <td className="py-2 px-4">
                        <div className="font-semibold text-gray-900">{sep.employee?.fullName}</div>
                        <div className="text-[11px] font-mono text-gray-400">
                          {sep.employee?.employeeCode} • {sep.employee?.department?.name}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="date"
                          value={editResignationDate}
                          onChange={(e) => setEditResignationDate(e.target.value)}
                          className="w-full text-[11px] px-1.5 py-1 border border-gray-300 rounded bg-white"
                          title="Resignation Date"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="date"
                          value={editLastWorkingDate}
                          onChange={(e) => setEditLastWorkingDate(e.target.value)}
                          className="w-full text-[11px] px-1.5 py-1 border border-rose-300 rounded bg-rose-50/40 text-rose-900 font-medium"
                          title="Last Working Day / Exit Date"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-gray-500 italic">
                        Auto
                      </td>
                      <td className="py-2.5 px-4 text-gray-500 italic">
                        Auto
                      </td>
                      <td className="py-2 px-3 space-y-1">
                        <select
                          value={editSeparationType}
                          onChange={(e) => setEditSeparationType(e.target.value as any)}
                          className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white font-medium"
                        >
                          <option value="RESIGNATION">Resigned</option>
                          <option value="TERMINATION">Terminated</option>
                          <option value="CONTRACT_END">Contract ended</option>
                          <option value="RETIREMENT">Retired</option>
                          <option value="ABSCONDING">Left without notice</option>
                        </select>
                        <select
                          value={editReasonCategoryId}
                          onChange={(e) => setEditReasonCategoryId(e.target.value)}
                          className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white text-gray-700"
                        >
                          {reasonCategories
                            .filter(
                              (rc) => rc.isActive !== false || rc.id === sep.reasonCategoryId,
                            )
                            .map((rc) => (
                              <option key={rc.id} value={rc.id}>{rc.name}</option>
                            ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={editClearanceStatus}
                          onChange={(e) => setEditClearanceStatus(e.target.value as any)}
                          className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In progress</option>
                          <option value="DONE">Done</option>
                        </select>
                      </td>
                      {!isRestricted && (
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.01"
                            value={editSettlementAmount}
                            onChange={(e) => setEditSettlementAmount(e.target.value)}
                            placeholder="0.00"
                            className="w-24 text-[11px] px-1.5 py-1 border border-gray-300 rounded bg-white font-mono"
                          />
                        </td>
                      )}
                      <td className="py-2 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => saveQuickEdit(sep.id)}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelQuickEdit}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded text-[11px] transition-colors"
                        >
                          <X className="w-3 h-3" />
                          Cancel
                        </button>
                      </td>
                    </tr>
                  );
                }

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
                      <div className="text-[11px] text-gray-400">{friendlyLabel(sep.separationType)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={sep.clearanceStatus} />
                    </td>
                    {!isRestricted && (
                      <td className="py-3 px-4">
                        <MoneyText amount={sep.finalSettlementAmount} />
                      </td>
                    )}
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {isQuickEditMode && hasRole('ADMIN') && (
                        <button
                          type="button"
                          onClick={() => startQuickEdit(sep)}
                          className="text-xs font-semibold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 inline-flex items-center gap-1 mr-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          Quick Edit
                        </button>
                      )}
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
                      title="No exit records"
                      description="No exits match the selected filters."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-3 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 bg-gray-50/50">
          <div className="flex items-center gap-3">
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

            <div className="flex items-center gap-1.5 border-l border-gray-300 pl-3">
              <label htmlFor="pageSizeSelect" className="text-gray-500">Show:</label>
              <select
                id="pageSizeSelect"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-white border border-gray-300 rounded px-1.5 py-0.5 text-xs text-gray-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-600"
              >
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={10000}>All</option>
              </select>
            </div>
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
