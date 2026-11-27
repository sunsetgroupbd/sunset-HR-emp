'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';
import {
  Employee,
  SalaryHistory,
  Separation,
  AuditLogItem,
  Department,
  Designation,
} from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { MoneyText } from '@/components/ui/money-text';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/auth-context';
import { formatDurationDays } from '@/lib/utils';
import {
  User,
  Briefcase,
  CreditCard,
  History,
  UserX,
  FileText,
  Plus,
  ArrowLeft,
  Calendar,
  Building,
  Printer,
} from 'lucide-react';
import { PrintHeader } from '@/components/ui/print-header';

export default function EmployeeProfilePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { hasRole, isRestricted } = useAuth();

  const id = params.id as string;
  const [activeTab, setActiveTab] = useState<'details' | 'salary' | 'separation' | 'audit'>('details');

  // Salary Change Dialog state
  const [isSalaryDialogOpen, setIsSalaryDialogOpen] = useState(false);
  const [effectiveDate, setEffectiveDate] = useState('');
  const [newSalary, setNewSalary] = useState('');
  const [changeType, setChangeType] = useState('INCREMENT');
  const [salaryRemarks, setSalaryRemarks] = useState('');
  const [salaryChangeDept, setSalaryChangeDept] = useState('');
  const [salaryChangeDesig, setSalaryChangeDesig] = useState('');
  const [salaryError, setSalaryError] = useState<string | null>(null);

  // Separation Cancel dialog state
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // 1. Employee Data
  const { data: employee, isLoading } = useQuery<Employee>({
    queryKey: ['employee', id],
    queryFn: () => apiFetch(`/employees/${id}`),
  });

  // 2. Salary History
  const { data: salaryHistory = [] } = useQuery<SalaryHistory[]>({
    queryKey: ['employee', id, 'salary-history'],
    queryFn: () => apiFetch(`/employees/${id}/salary-history`),
    enabled: activeTab === 'salary' || !isRestricted,
  });

  // 3. Employee Audit
  const { data: auditLogs = [] } = useQuery<AuditLogItem[]>({
    queryKey: ['employee', id, 'audit'],
    queryFn: () => apiFetch(`/employees/${id}/audit`),
    enabled: activeTab === 'audit',
  });

  // 4. Separation query (if resigned)
  const { data: separationData } = useQuery<Separation>({
    queryKey: ['employee', id, 'separation'],
    queryFn: async () => {
      // Find separation by query
      const res = await apiFetch<any>(`/separations?q=${employee?.employeeCode}`);
      return res?.data?.[0];
    },
    enabled: employee?.status === 'RESIGNED',
  });

  // Lookups for salary change dialog
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
    enabled: isSalaryDialogOpen,
  });

  const { data: designations = [] } = useQuery<Designation[]>({
    queryKey: ['designations'],
    queryFn: () => apiFetch('/designations'),
    enabled: isSalaryDialogOpen,
  });

  // Handle Add Salary Change Submit
  const handleSalarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalaryError(null);

    try {
      await apiFetch(`/employees/${id}/salary-changes`, {
        method: 'POST',
        body: JSON.stringify({
          effectiveDate,
          salary: newSalary,
          changeType,
          remarks: salaryRemarks || undefined,
          departmentId: salaryChangeDept || undefined,
          designationId: salaryChangeDesig || undefined,
        }),
      });

      queryClient.invalidateQueries({ queryKey: ['employee', id] });
      queryClient.invalidateQueries({ queryKey: ['employee', id, 'salary-history'] });
      setIsSalaryDialogOpen(false);
      setNewSalary('');
      setSalaryRemarks('');
    } catch (err: any) {
      setSalaryError(err.message || 'Failed to apply salary change');
    }
  };

  // Handle Cancel Separation
  const handleCancelSeparation = async () => {
    if (!separationData?.id || !cancelReason.trim()) return;

    try {
      await apiFetch(`/separations/${separationData.id}?reason=${encodeURIComponent(cancelReason)}`, {
        method: 'DELETE',
      });

      queryClient.invalidateQueries({ queryKey: ['employee', id] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsCancelDialogOpen(false);
      setCancelReason('');
    } catch (err: any) {
      alert(err.message || 'Failed to cancel separation');
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-xs text-gray-400">
        Loading employee profile...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="p-12 text-center text-xs text-rose-600">
        Employee record not found
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Printable Header for physical B&W paper printouts */}
      <PrintHeader
        title={`Employee Profile: ${employee.fullName}`}
        subtitle={`Employee ID: ${employee.employeeCode} • ${employee.department?.name || 'Department N/A'} • ${employee.designation?.name || 'Designation N/A'}`}
        meta={[
          { label: 'Status', value: employee.status },
          { label: 'Employment Type', value: employee.employmentType },
          { label: 'Joined', value: employee.joiningDate },
          { label: 'Phone', value: employee.phone },
        ]}
      />

      {/* Back button and profile header */}
      <div className="no-print flex items-center gap-2 text-xs text-gray-500 mb-2">
        <Link href="/employees" className="hover:text-gray-900 flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Employees
        </Link>
      </div>

      <div className="no-print">
        <PageHeader
          title={`${employee.fullName} (${employee.employeeCode})`}
          description={`${employee.designation?.name || 'No designation'} • ${
            employee.department?.name || 'No department'
          }`}
          actions={
            <div className="flex items-center gap-2">
              <StatusBadge status={employee.status} />
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-md border border-gray-300 text-xs font-semibold text-gray-900 bg-white hover:bg-gray-50 flex items-center gap-1.5 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Dossier
              </button>
              {hasRole('ADMIN', 'HR') && (
                <>
                  <Link
                    href={`/employees/${employee.id}/edit`}
                    className="px-3 py-1.5 rounded-md border border-gray-300 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                  >
                    Edit Profile
                  </Link>
                  {employee.status === 'ACTIVE' && (
                    <Link
                      href={`/separations/new?employeeId=${employee.id}`}
                      className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-xs font-medium text-white"
                    >
                      Resign Employee
                    </Link>
                  )}
                </>
              )}
            </div>
          }
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
          {[
            { key: 'details', label: 'Details', icon: User },
            ...(!isRestricted
              ? [{ key: 'salary', label: 'Salary History', icon: History }]
              : []),
            { key: 'separation', label: 'Separation & Exit', icon: UserX },
            { key: 'audit', label: 'Audit Trail', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-3 px-1 text-xs font-medium border-b-2 flex items-center gap-2 transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-600 font-semibold'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: DETAILS */}
      {activeTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Info */}
          <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-600" />
              Personal Information
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-gray-400">Full Name</dt>
                <dd className="font-medium text-gray-900 mt-0.5">{employee.fullName}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Employee Code</dt>
                <dd className="font-mono font-medium text-gray-900 mt-0.5">{employee.employeeCode}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Work Email</dt>
                <dd className="text-gray-900 mt-0.5">{employee.email}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Phone</dt>
                <dd className="text-gray-900 mt-0.5">{employee.phone}</dd>
              </div>
              {!isRestricted && (
                <div>
                  <dt className="text-gray-400">National ID (NID)</dt>
                  <dd className="font-mono text-gray-900 mt-0.5">{employee.nid || '—'}</dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="text-gray-400">Address</dt>
                <dd className="text-gray-900 mt-0.5">{employee.address || '—'}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Emergency Contact</dt>
                <dd className="text-gray-900 mt-0.5">
                  {employee.emergencyContactName || '—'}{' '}
                  {employee.emergencyContactPhone && `(${employee.emergencyContactPhone})`}
                </dd>
              </div>
            </dl>
          </div>

          {/* Job & Department */}
          <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              Job & Department
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-gray-400">Department</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  {employee.department?.name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-400">Designation</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  {employee.designation?.name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-400">Employment Type</dt>
                <dd className="text-gray-900 mt-0.5">{employee.employmentType}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Grade</dt>
                <dd className="text-gray-900 mt-0.5">{employee.grade || '—'}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Recruitment Date</dt>
                <dd className="text-gray-900 mt-0.5">
                  <DateText date={employee.recruitmentDate} />
                </dd>
              </div>
              <div>
                <dt className="text-gray-400">Joining Date</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  <DateText date={employee.joiningDate} />
                </dd>
              </div>
              <div>
                <dt className="text-gray-400">Probation End Date</dt>
                <dd className="text-gray-900 mt-0.5">
                  <DateText date={employee.probationEndDate} />
                </dd>
              </div>
              <div>
                <dt className="text-gray-400">Contract End Date</dt>
                <dd className="text-gray-900 mt-0.5">
                  <DateText date={employee.contractEndDate} />
                </dd>
              </div>
            </dl>
          </div>

          {/* Compensation & Banking (Omitted for MANAGER / VIEWER) */}
          {!isRestricted && (
            <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4 sm:col-span-2">
              <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                Compensation & Banking Details
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3 text-xs">
                <div>
                  <dt className="text-gray-400">Current Salary</dt>
                  <dd className="text-base font-semibold text-gray-900 mt-0.5">
                    <MoneyText amount={employee.currentSalary} />
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-400">Bank Name</dt>
                  <dd className="text-gray-900 mt-0.5">{employee.bankName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-gray-400">Bank Account No</dt>
                  <dd className="font-mono text-gray-900 mt-0.5">{employee.bankAccountNo || '—'}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SALARY HISTORY */}
      {activeTab === 'salary' && !isRestricted && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Salary History & Promotion Timeline
            </h3>
            {hasRole('ADMIN', 'HR') && (
              <button
                onClick={() => setIsSalaryDialogOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Salary Change
              </button>
            )}
          </div>

          <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Effective Date</th>
                  <th className="py-2.5 px-4">New Salary</th>
                  <th className="py-2.5 px-4">Change Type</th>
                  <th className="py-2.5 px-4">Department & Role</th>
                  <th className="py-2.5 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {salaryHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/75">
                    <td className="py-2.5 px-4 font-medium text-gray-900">
                      <DateText date={item.effectiveDate} />
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      <MoneyText amount={item.salary} />
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={item.changeType} />
                    </td>
                    <td className="py-2.5 px-4 text-gray-600">
                      {item.designation?.name || '—'} ({item.department?.name || '—'})
                    </td>
                    <td className="py-2.5 px-4 text-gray-500">{item.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SEPARATION */}
      {activeTab === 'separation' && (
        <div className="bg-white rounded-md border border-gray-200 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
            Separation Details
          </h3>

          {employee.status === 'RESIGNED' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-gray-50 border border-gray-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-gray-400 block">Resignation Date</span>
                  <span className="font-medium text-gray-900 block mt-0.5">
                    <DateText date={separationData?.resignationDate} />
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Last Working Date</span>
                  <span className="font-medium text-gray-900 block mt-0.5">
                    <DateText date={separationData?.lastWorkingDate} />
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Notice Period Served</span>
                  <span className="font-semibold text-gray-900 block mt-0.5">
                    {separationData?.noticeDays ?? '—'} day(s)
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Total Service Length</span>
                  <span className="font-semibold text-gray-900 block mt-0.5">
                    {separationData?.serviceDays && separationData.serviceDays >= 0 ? (
                      <>
                        {separationData.serviceDays} days{' '}
                        <span className="text-xs font-normal text-gray-500">
                          ({formatDurationDays(separationData.serviceDays)})
                        </span>
                      </>
                    ) : (
                      '—'
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Separation Type</span>
                  <span className="font-medium text-gray-900 block mt-0.5">
                    {separationData?.separationType || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Reason Category</span>
                  <span className="font-medium text-gray-900 block mt-0.5">
                    {separationData?.reasonCategory?.name || '—'}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-gray-400 block">Reason Detail</span>
                  <span className="text-gray-900 block mt-0.5">
                    {separationData?.reasonDetail || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Clearance Status</span>
                  <span className="block mt-0.5">
                    <StatusBadge status={separationData?.clearanceStatus || 'PENDING'} />
                  </span>
                </div>
                {!isRestricted && (
                  <div>
                    <span className="text-gray-400 block">Final Settlement Amount</span>
                    <span className="font-medium text-gray-900 block mt-0.5">
                      <MoneyText amount={separationData?.finalSettlementAmount} />
                    </span>
                  </div>
                )}
              </div>

              {/* Cancel Separation Action (ADMIN / HR) */}
              {hasRole('ADMIN', 'HR') && separationData && (
                <div className="pt-2">
                  <button
                    onClick={() => setIsCancelDialogOpen(true)}
                    className="px-3.5 py-1.5 rounded-md border border-rose-300 text-xs font-medium text-rose-700 bg-white hover:bg-rose-50"
                  >
                    Cancel Separation (Restore to ACTIVE)
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-xs text-gray-500 mb-4">
                This employee is currently in <span className="font-semibold text-emerald-600">ACTIVE</span> status.
              </p>
              {hasRole('ADMIN', 'HR') && (
                <Link
                  href={`/separations/new?employeeId=${employee.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-xs font-medium text-white"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Initiate Separation / Resignation
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Performed By</th>
                <th className="py-2.5 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50/75">
                  <td className="py-2.5 px-4 font-mono text-gray-600">
                    <DateText date={log.createdAt} />
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-gray-900">
                    <StatusBadge status={log.action} />
                  </td>
                  <td className="py-2.5 px-4 text-gray-700">
                    {log.user?.name || 'System / Batch'} ({log.user?.role || 'AUTO'})
                  </td>
                  <td className="py-2.5 px-4 text-gray-500 font-mono text-[11px] max-w-xs truncate">
                    {log.afterJson ? JSON.stringify(log.afterJson) : '—'}
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    No audit records available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* DIALOG: Add Salary Change */}
      {isSalaryDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-md border border-gray-200 shadow-sm p-6">
            <h3 className="text-base font-semibold text-gray-900">
              Record Salary Change / Increment
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Effective date cannot be before the latest salary change record.
            </p>

            {salaryError && (
              <div className="mt-3 p-2.5 rounded bg-rose-50 text-xs text-rose-700 border border-rose-200">
                {salaryError}
              </div>
            )}

            <form onSubmit={handleSalarySubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Effective Date *
                </label>
                <input
                  type="date"
                  required
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  New Salary (BDT) *
                </label>
                <input
                  type="text"
                  required
                  value={newSalary}
                  onChange={(e) => setNewSalary(e.target.value)}
                  placeholder="55000.00"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Change Type *
                </label>
                <select
                  value={changeType}
                  onChange={(e) => setChangeType(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
                >
                  <option value="INCREMENT">INCREMENT</option>
                  <option value="PROMOTION">PROMOTION</option>
                  <option value="TRANSFER">TRANSFER</option>
                  <option value="CORRECTION">CORRECTION</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Department (Optional)
                </label>
                <select
                  value={salaryChangeDept}
                  onChange={(e) => setSalaryChangeDept(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
                >
                  <option value="">Keep Current ({employee.department?.name})</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Designation (Optional)
                </label>
                <select
                  value={salaryChangeDesig}
                  onChange={(e) => setSalaryChangeDesig(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
                >
                  <option value="">Keep Current ({employee.designation?.name})</option>
                  {designations.map((des) => (
                    <option key={des.id} value={des.id}>
                      {des.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Remarks / Reason
                </label>
                <input
                  type="text"
                  value={salaryRemarks}
                  onChange={(e) => setSalaryRemarks(e.target.value)}
                  placeholder="e.g. Annual performance appraisal"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSalaryDialogOpen(false)}
                  className="px-3 py-1.5 rounded border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  Apply Change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG: Cancel Separation */}
      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        title="Cancel Separation"
        description="Are you sure you want to cancel this resignation record? The employee will be restored back to ACTIVE status and this action will be permanently audited."
        confirmLabel="Cancel Separation"
        isDestructive={true}
        onCancel={() => setIsCancelDialogOpen(false)}
        onConfirm={handleCancelSeparation}
      >
        <div className="mt-3">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Reason for Cancellation *
          </label>
          <input
            type="text"
            required
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Resignation withdrawn and approved by CEO"
            className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
