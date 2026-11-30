'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';
import {
  Employee,
  ReasonCategory,
  SeparationType,
  ClearanceStatus,
} from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { MoneyText } from '@/components/ui/money-text';
import { computeDaysDifference } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { UserCheck, Calendar, Clock, AlertCircle } from 'lucide-react';

function SeparationFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { isRestricted } = useAuth();

  const preselectedEmployeeId = searchParams.get('employeeId') || '';
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(preselectedEmployeeId);

  // Form fields
  const [resignationDate, setResignationDate] = useState(new Date().toISOString().slice(0, 10));
  const [lastWorkingDate, setLastWorkingDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [separationType, setSeparationType] = useState<SeparationType>('RESIGNATION');
  const [reasonCategoryId, setReasonCategoryId] = useState('');
  const [reasonDetail, setReasonDetail] = useState('');
  const [rehireEligible, setRehireEligible] = useState(true);
  const [clearanceStatus, setClearanceStatus] = useState<ClearanceStatus>('PENDING');
  const [finalSettlementAmount, setFinalSettlementAmount] = useState('');
  const [settlementDate, setSettlementDate] = useState('');
  const [exitInterviewDone, setExitInterviewDone] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch active employees for picker
  const { data: employeesRes } = useQuery<{ data: Employee[] }>({
    queryKey: ['employees', 'active-list'],
    queryFn: () => apiFetch('/employees?status=ACTIVE&pageSize=10000'),
  });

  const activeEmployees = employeesRes?.data || [];

  // Fetch selected employee details
  const { data: selectedEmployee } = useQuery<Employee>({
    queryKey: ['employee', selectedEmployeeId],
    queryFn: () => apiFetch(`/employees/${selectedEmployeeId}`),
    enabled: !!selectedEmployeeId,
  });

  // Fetch reason categories
  const { data: reasonCategories = [] } = useQuery<ReasonCategory[]>({
    queryKey: ['reason-categories'],
    queryFn: () => apiFetch('/reason-categories'),
  });

  // Live computed calculations
  // noticeDays = lastWorkingDate - resignationDate
  // serviceDays = lastWorkingDate - joiningDate
  const noticeDays = computeDaysDifference(resignationDate, lastWorkingDate);
  const serviceDays = selectedEmployee?.joiningDate
    ? computeDaysDifference(selectedEmployee.joiningDate, lastWorkingDate)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedEmployeeId) {
      setError('Please select an employee');
      return;
    }

    if (!reasonCategoryId) {
      setError('Please select a reason category');
      return;
    }

    if (noticeDays < 0) {
      setError('Last working date cannot be before resignation date');
      return;
    }

    if (serviceDays < 0) {
      setError('Last working date cannot be before employee joining date');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/separations', {
        method: 'POST',
        body: JSON.stringify({
          employeeId: selectedEmployeeId,
          resignationDate,
          lastWorkingDate,
          separationType,
          reasonCategoryId,
          reasonDetail: reasonDetail || undefined,
          rehireEligible,
          clearanceStatus,
          finalSettlementAmount: finalSettlementAmount || undefined,
          settlementDate: settlementDate || undefined,
          exitInterviewDone,
          remarks: remarks || undefined,
        }),
      });

      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['employee', selectedEmployeeId] });
      queryClient.invalidateQueries({ queryKey: ['separations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });

      router.push(`/employees/${selectedEmployeeId}`);
    } catch (err: any) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to record separation');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Record Employee Separation / Resignation"
        description="Initiating separation sets the employee status to RESIGNED and auto-calculates notice and service durations."
      />

      {error && (
        <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Select Employee */}
        <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
            Employee Selection
          </h3>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Select Active Employee *
            </label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            >
              <option value="">Choose an employee...</option>
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.employeeCode} - {emp.fullName} ({emp.department?.name || 'No Dept'})
                </option>
              ))}
            </select>
          </div>

          {/* Selected Employee Summary Card */}
          {selectedEmployee && (
            <div className="p-3.5 rounded-md bg-indigo-50/50 border border-indigo-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-gray-400 block text-[11px]">Full Name</span>
                <span className="font-semibold text-gray-900 block mt-0.5">
                  {selectedEmployee.fullName}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">Department</span>
                <span className="text-gray-800 block mt-0.5">
                  {selectedEmployee.department?.name || '—'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">Designation</span>
                <span className="text-gray-800 block mt-0.5">
                  {selectedEmployee.designation?.name || '—'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[11px]">Joining Date</span>
                <span className="text-gray-900 font-medium block mt-0.5">
                  <DateText date={selectedEmployee.joiningDate} />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 2. Dates & Computed Durations */}
        <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
            Dates & Live Calculations
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Resignation Notice Date *
              </label>
              <input
                type="date"
                required
                value={resignationDate}
                onChange={(e) => setResignationDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Last Working Date *
              </label>
              <input
                type="date"
                required
                value={lastWorkingDate}
                onChange={(e) => setLastWorkingDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              />
            </div>
          </div>

          {/* Live Computed Metrics */}
          <div className="p-4 rounded-md bg-gray-50 border border-gray-200 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] text-gray-500 block uppercase font-medium">
                  Notice Days (Computed)
                </span>
                <span className="text-base font-semibold text-gray-900 block mt-0.5">
                  {noticeDays} day(s)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] text-gray-500 block uppercase font-medium">
                  Total Service Length
                </span>
                <span className="text-base font-semibold text-gray-900 block mt-0.5">
                  {serviceDays} day(s)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Reason & Clearance Details */}
        <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
            Classification & Clearance
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Separation Type *
              </label>
              <select
                value={separationType}
                onChange={(e) => setSeparationType(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              >
                <option value="RESIGNATION">RESIGNATION</option>
                <option value="TERMINATION">TERMINATION</option>
                <option value="CONTRACT_END">CONTRACT_END</option>
                <option value="RETIREMENT">RETIREMENT</option>
                <option value="ABSCONDING">ABSCONDING</option>
                <option value="DEATH">DEATH</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Reason Category *
              </label>
              <select
                value={reasonCategoryId}
                onChange={(e) => setReasonCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              >
                <option value="">Select Reason Category</option>
                {reasonCategories.map((rc) => (
                  <option key={rc.id} value={rc.id}>
                    {rc.name} ({rc.isVoluntary ? 'Voluntary' : 'Involuntary'})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Detailed Reason Notes
              </label>
              <textarea
                rows={2}
                value={reasonDetail}
                onChange={(e) => setReasonDetail(e.target.value)}
                placeholder="Specific context or employee feedback..."
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Clearance Status
              </label>
              <select
                value={clearanceStatus}
                onChange={(e) => setClearanceStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              >
                <option value="PENDING">PENDING</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="DONE">DONE</option>
              </select>
            </div>

            {!isRestricted && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Final Settlement Amount (BDT)
                </label>
                <input
                  type="text"
                  value={finalSettlementAmount}
                  onChange={(e) => setFinalSettlementAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white font-mono"
                />
              </div>
            )}

            <div className="flex items-center gap-6 sm:col-span-2 pt-2">
              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rehireEligible}
                  onChange={(e) => setRehireEligible(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                />
                <span>Eligible for future rehire</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exitInterviewDone}
                  onChange={(e) => setExitInterviewDone(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                />
                <span>Exit Interview Completed</span>
              </label>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md disabled:opacity-50"
          >
            {isSubmitting ? 'Recording...' : 'Confirm Resignation'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function NewSeparationPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-gray-400">
          Loading separation form...
        </div>
      }
    >
      <SeparationFormContent />
    </Suspense>
  );
}
