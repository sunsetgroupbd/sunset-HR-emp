'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import {
  Employee,
  Department,
  Designation,
  PaginatedResponse,
  EmployeeStatus,
  EmploymentType,
} from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { MoneyText } from '@/components/ui/money-text';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/auth-context';
import { friendlyLabel } from '@/lib/labels';
import {
  Search,
  Plus,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Edit2,
  Check,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

export default function EmployeesListPage() {
  const queryClient = useQueryClient();
  const { hasRole, isRestricted } = useAuth();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [status, setStatus] = useState<EmployeeStatus | ''>('');
  const [employmentType, setEmploymentType] = useState<EmploymentType | ''>('');
  const [sortField, setSortField] = useState('joiningDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Super Admin Quick Edit Mode
  const [isQuickEditMode, setIsQuickEditMode] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editJoiningDate, setEditJoiningDate] = useState('');
  const [editContractEndDate, setEditContractEndDate] = useState('');
  const [editExitDate, setEditExitDate] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editDesigId, setEditDesigId] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const startQuickEdit = (emp: Employee) => {
    setEditingRowId(emp.id);
    setEditFullName(emp.fullName);
    setEditPhone(emp.phone);
    setEditJoiningDate(emp.joiningDate ? emp.joiningDate.slice(0, 10) : '');
    setEditContractEndDate(emp.contractEndDate ? emp.contractEndDate.slice(0, 10) : '');
    setEditExitDate(
      emp.separation?.lastWorkingDate
        ? emp.separation.lastWorkingDate.slice(0, 10)
        : (emp.separation?.resignationDate ? emp.separation.resignationDate.slice(0, 10) : '')
    );
    setEditDeptId(emp.departmentId || '');
    setEditDesigId(emp.designationId || '');
    setEditSalary(emp.currentSalary || '');
  };

  const cancelQuickEdit = () => {
    setEditingRowId(null);
  };

  const saveQuickEdit = async (empId: string) => {
    setIsSaving(true);
    try {
      await apiFetch(`/employees/${empId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editFullName,
          phone: editPhone,
          joiningDate: editJoiningDate || undefined,
          contractEndDate: editContractEndDate || undefined,
          exitDate: editExitDate || undefined,
          departmentId: editDeptId || undefined,
          designationId: editDesigId || undefined,
        }),
      });

      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setEditingRowId(null);
    } catch (err: any) {
      alert(err.message || 'Could not update the employee');
    } finally {
      setIsSaving(false);
    }
  };

  // Lookups
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  const { data: designations = [] } = useQuery<Designation[]>({
    queryKey: ['designations'],
    queryFn: () => apiFetch('/designations'),
  });

  // Query params
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  params.set('sort', `${sortField}:${sortDir}`);
  if (q) params.set('q', q);
  if (departmentId) params.set('departmentId', departmentId);
  if (designationId) params.set('designationId', designationId);
  if (status) params.set('status', status);
  if (employmentType) params.set('employmentType', employmentType);

  const { data: res, isLoading } = useQuery<PaginatedResponse<Employee>>({
    queryKey: ['employees', page, pageSize, q, departmentId, designationId, status, employmentType, sortField, sortDir],
    queryFn: () => apiFetch(`/employees?${params.toString()}`),
  });

  const employees = res?.data || [];
  const total = res?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize) || 1;

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleExport = () => {
    const exportUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4050'}/exports/employees?${params.toString()}`;
    window.open(exportUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        description="Search, view and manage current and past employees."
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
                {isQuickEditMode ? 'Exit Quick Edit' : 'Quick Edit (Admin)'}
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
                href="/employees/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Employee
              </Link>
            )}
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-md border border-gray-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search box */}
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Employee ID, name, phone, email or national ID..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>

          {/* Department */}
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

          {/* Status */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as any);
              setPage(1);
            }}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="RESIGNED">Left</option>
          </select>

          {/* Employment Type */}
          <select
            value={employmentType}
            onChange={(e) => {
              setEmploymentType(e.target.value as any);
              setPage(1);
            }}
            className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            <option value="">All Job Types</option>
            <option value="PERMANENT">Permanent</option>
            <option value="PROBATION">Probation</option>
            <option value="CONTRACT">Contract</option>
            <option value="PART_TIME">Part-time</option>
            <option value="INTERN">Intern</option>
          </select>
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium sticky top-0">
              <tr>
                <th className="py-3 px-3 w-12 text-center text-gray-400 font-semibold select-none">
                  SL
                </th>
                <th
                  onClick={() => handleSort('employeeCode')}
                  className="py-3 px-4 cursor-pointer hover:text-gray-900 select-none"
                >
                  Employee ID
                </th>
                <th
                  onClick={() => handleSort('fullName')}
                  className="py-3 px-4 cursor-pointer hover:text-gray-900 select-none"
                >
                  Name
                </th>
                <th className="py-3 px-4">Job & Department</th>
                <th className="py-3 px-4">Job Type</th>
                <th
                  onClick={() => handleSort('joiningDate')}
                  className="py-3 px-4 cursor-pointer hover:text-gray-900 select-none"
                >
                  Joining Date
                </th>
                {!isRestricted && (
                  <th
                    onClick={() => handleSort('currentSalary')}
                    className="py-3 px-4 cursor-pointer hover:text-gray-900 select-none"
                  >
                    Salary
                  </th>
                )}
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.map((emp, index) => {
                const isEditing = editingRowId === emp.id;
                const slNo = (page - 1) * pageSize + index + 1;

                if (isEditing) {
                  return (
                    <tr key={emp.id} className="bg-amber-50/70 border-y-2 border-amber-300">
                      <td className="py-2.5 px-3 text-center font-mono text-gray-500 font-medium">
                        {slNo}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium text-gray-900">
                        {emp.employeeCode}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          className="w-full text-xs px-2 py-1 border border-gray-300 rounded bg-white font-medium"
                          placeholder="Full Name"
                        />
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full text-[11px] px-2 py-0.5 border border-gray-200 rounded bg-white mt-1 text-gray-600"
                          placeholder="Phone / Mobile"
                        />
                      </td>
                      <td className="py-2 px-3 space-y-1">
                        <select
                          value={editDeptId}
                          onChange={(e) => setEditDeptId(e.target.value)}
                          className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white"
                        >
                          <option value="">Select Department</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                        <select
                          value={editDesigId}
                          onChange={(e) => setEditDesigId(e.target.value)}
                          className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white"
                        >
                          <option value="">Select Job Title</option>
                          {designations.map((des) => (
                            <option key={des.id} value={des.id}>{des.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <div className="text-gray-700 font-medium text-xs mb-1">{friendlyLabel(emp.employmentType)}</div>
                        <label className="block text-[10px] text-gray-500 font-medium mb-0.5">Contract End</label>
                        <input
                          type="date"
                          value={editContractEndDate}
                          onChange={(e) => setEditContractEndDate(e.target.value)}
                          className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white"
                          title="Contract End Date"
                        />
                      </td>
                      <td className="py-2 px-3 space-y-1">
                        <div>
                          <label className="block text-[10px] text-gray-500 font-medium mb-0.5">Join Date</label>
                          <input
                            type="date"
                            value={editJoiningDate}
                            onChange={(e) => setEditJoiningDate(e.target.value)}
                            className="w-full text-[11px] px-1.5 py-0.5 border border-gray-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-rose-600 font-medium mb-0.5">Exit Date</label>
                          <input
                            type="date"
                            value={editExitDate}
                            onChange={(e) => setEditExitDate(e.target.value)}
                            className="w-full text-[11px] px-1.5 py-0.5 border border-rose-300 rounded bg-rose-50/40 text-rose-900"
                            title="Exit Date"
                          />
                        </div>
                      </td>
                      {!isRestricted && (
                        <td className="py-2.5 px-4">
                          <MoneyText amount={emp.currentSalary} />
                        </td>
                      )}
                      <td className="py-2.5 px-4">
                        <StatusBadge status={emp.status} />
                      </td>
                      <td className="py-2 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => saveQuickEdit(emp.id)}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors"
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
                  <tr key={emp.id} className="hover:bg-gray-50/75 transition-colors">
                    <td className="py-3 px-3 text-center font-mono text-gray-400 font-medium">
                      {slNo}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-gray-900">
                      <Link
                        href={`/employees/${emp.id}`}
                        className="hover:text-indigo-600 hover:underline"
                      >
                        {emp.employeeCode}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-gray-900">{emp.fullName}</div>
                      <div className="text-[11px] text-gray-400">{emp.email || emp.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-gray-800 font-medium">
                        {emp.designation?.name || '—'}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        {emp.department?.name || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-gray-600 font-medium">{friendlyLabel(emp.employmentType)}</div>
                      {emp.contractEndDate && (
                        <div className="text-[11px] text-amber-700 mt-0.5">
                          End: <DateText date={emp.contractEndDate} />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <DateText date={emp.joiningDate} />
                      </div>
                      {emp.separation?.lastWorkingDate && (
                        <div className="text-[11px] text-rose-600 mt-0.5 font-medium">
                          Exit: <DateText date={emp.separation.lastWorkingDate} />
                        </div>
                      )}
                    </td>
                    {!isRestricted && (
                      <td className="py-3 px-4">
                        <MoneyText amount={emp.currentSalary} />
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <StatusBadge status={emp.status} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {isQuickEditMode && hasRole('ADMIN') && (
                        <button
                          type="button"
                          onClick={() => startQuickEdit(emp)}
                          className="text-xs font-semibold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 inline-flex items-center gap-1 mr-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          Quick Edit
                        </button>
                      )}
                      <Link
                        href={`/employees/${emp.id}`}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                      >
                        View
                      </Link>
                      {hasRole('ADMIN', 'HR') && (
                        <>
                          <Link
                            href={`/employees/${emp.id}/edit`}
                            className="text-xs font-medium text-gray-600 hover:text-gray-900"
                          >
                            Edit
                          </Link>
                          {emp.status === 'ACTIVE' && (
                            <Link
                              href={`/separations/new?employeeId=${emp.id}`}
                              className="text-xs font-medium text-rose-600 hover:text-rose-800"
                            >
                              Resign
                            </Link>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}

              {employees.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={isRestricted ? 7 : 8} className="py-12">
                    <EmptyState
                      title="No employees found"
                      description="Try adjusting your search criteria or filters, or add a new employee."
                      action={
                        hasRole('ADMIN', 'HR') ? (
                          <Link
                            href="/employees/new"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Employee
                          </Link>
                        ) : undefined
                      }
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
              of <span className="font-semibold text-gray-900">{total}</span> employees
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
