'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import {
  DashboardSummary,
  DashboardMonthly,
  DashboardDepartment,
  DashboardReason,
  DashboardTenure,
  DashboardUpcoming,
  Department,
} from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { MoneyText } from '@/components/ui/money-text';
import { DashboardCharts } from '@/components/dashboard/dashboard-charts';
import { computeDaysDifference } from '@/lib/utils';
import {
  Users,
  UserCheck,
  UserPlus,
  UserMinus,
  TrendingDown,
  DollarSign,
  Calendar,
  AlertTriangle,
} from 'lucide-react';

export default function DashboardPage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState<number | undefined>(currentYear);
  const [month, setMonth] = useState<number | undefined>(undefined);
  const [departmentId, setDepartmentId] = useState<string>('');

  // Fetch departments for filter
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  // Query params
  const queryParams = new URLSearchParams();
  if (year) queryParams.set('year', String(year));
  if (month) queryParams.set('month', String(month));
  if (departmentId) queryParams.set('departmentId', departmentId);

  const filterQuery = queryParams.toString() ? `?${queryParams.toString()}` : '';

  // Dashboard queries
  const { data: summary, isLoading: loadingSummary } = useQuery<DashboardSummary>({
    queryKey: ['dashboard', 'summary', year, month, departmentId],
    queryFn: () => apiFetch(`/dashboard/summary${filterQuery}`),
  });

  const { data: monthlyData = [] } = useQuery<DashboardMonthly[]>({
    queryKey: ['dashboard', 'monthly', year, departmentId],
    queryFn: () => apiFetch(`/dashboard/monthly${filterQuery}`),
  });

  const { data: departmentData = [] } = useQuery<DashboardDepartment[]>({
    queryKey: ['dashboard', 'by-department', year, month],
    queryFn: () => apiFetch(`/dashboard/by-department${filterQuery}`),
  });

  const { data: reasonData = [] } = useQuery<DashboardReason[]>({
    queryKey: ['dashboard', 'by-reason', year, month, departmentId],
    queryFn: () => apiFetch(`/dashboard/by-reason${filterQuery}`),
  });

  const { data: tenureData = [] } = useQuery<DashboardTenure[]>({
    queryKey: ['dashboard', 'by-tenure', departmentId],
    queryFn: () => apiFetch(`/dashboard/by-tenure${filterQuery}`),
  });

  const { data: upcoming } = useQuery<DashboardUpcoming>({
    queryKey: ['dashboard', 'upcoming'],
    queryFn: () => apiFetch('/dashboard/upcoming?days=30'),
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="HR Analytics Dashboard"
        description="Headcount, recruitment, retention analytics and upcoming contract expirations."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {/* Year Selector */}
            <select
              value={year ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                setYear(val ? Number(val) : undefined);
                if (!val) setMonth(undefined);
              }}
              className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            >
              <option value="">All Years</option>
              {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>

            {/* Month Selector */}
            <select
              value={month || ''}
              disabled={!year}
              onChange={(e) => setMonth(e.target.value ? Number(e.target.value) : undefined)}
              className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              <option value="">All Months</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {new Date(2000, i).toLocaleString('default', { month: 'short' })}
                </option>
              ))}
            </select>

            {/* Department Selector */}
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="text-xs bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 max-w-[160px] truncate"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <KpiCard
          label="Ever Hired"
          value={loadingSummary ? '—' : summary?.totalEverHired ?? 0}
          icon={<Users className="w-4 h-4" />}
        />
        <KpiCard
          label="Active Headcount"
          value={loadingSummary ? '—' : summary?.activeHeadcount ?? 0}
          icon={<UserCheck className="w-4 h-4 text-emerald-600" />}
        />
        <KpiCard
          label="Hired in Period"
          value={loadingSummary ? '—' : summary?.hiredInPeriod ?? 0}
          icon={<UserPlus className="w-4 h-4 text-indigo-600" />}
        />
        <KpiCard
          label="Resigned in Period"
          value={loadingSummary ? '—' : summary?.resignedInPeriod ?? 0}
          icon={<UserMinus className="w-4 h-4 text-rose-500" />}
        />
        <KpiCard
          label="Attrition Rate"
          value={loadingSummary ? '—' : summary?.attritionRate ?? '0.00%'}
          icon={<TrendingDown className="w-4 h-4 text-amber-500" />}
          subtext={year ? 'Avg. headcount formula' : 'Cumulative (Resigned / Ever Hired)'}
        />
        {/* Sensitive Field: Only displayed if backend returned it (omitted for MANAGER/VIEWER) */}
        {summary?.monthlyPayroll !== undefined && (
          <KpiCard
            label="Monthly Payroll"
            value={<MoneyText amount={summary.monthlyPayroll} />}
            icon={<DollarSign className="w-4 h-4 text-emerald-600" />}
            className="col-span-2 sm:col-span-1"
          />
        )}
      </div>

      {/* Charts & Breakdown */}
      <DashboardCharts
        monthlyData={monthlyData}
        departmentData={departmentData}
        reasonData={reasonData}
        tenureData={tenureData}
        isAllYears={!year}
      />

      {/* Upcoming Probation & Contract Expirations */}
      <div className="bg-white rounded-md border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Upcoming Probation & Contract Expirations (Next 30 Days)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Employees with probation or contract end dates approaching. Amber tag indicates ≤ 15 days left.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Probation Endings */}
          <div>
            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2.5">
              Probation Period Ending ({upcoming?.probation?.length || 0})
            </h4>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {upcoming?.probation?.map((emp) => {
                const daysLeft = computeDaysDifference(todayStr, emp.probationEndDate);
                const isUrgent = daysLeft <= 15;
                return (
                  <div
                    key={emp.id}
                    className="flex items-center justify-between p-2.5 rounded-md border border-gray-100 bg-gray-50/50 hover:bg-gray-50 text-xs"
                  >
                    <div>
                      <Link
                        href={`/employees/${emp.id}`}
                        className="font-medium text-gray-900 hover:text-indigo-600"
                      >
                        {emp.fullName}
                      </Link>
                      <div className="text-[11px] text-gray-400">
                        {emp.employeeCode} • {emp.department?.name || 'No Dept'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-gray-600">
                        <DateText date={emp.probationEndDate} />
                      </div>
                      <span
                        className={`inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                          isUrgent
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {daysLeft} day(s) left
                      </span>
                    </div>
                  </div>
                );
              })}
              {(!upcoming?.probation || upcoming.probation.length === 0) && (
                <p className="text-xs text-gray-400 py-4 text-center">
                  No upcoming probation expirations in next 30 days
                </p>
              )}
            </div>
          </div>

          {/* Contract Endings */}
          <div>
            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2.5">
              Contract Ending ({upcoming?.contract?.length || 0})
            </h4>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {upcoming?.contract?.map((emp) => {
                const daysLeft = computeDaysDifference(todayStr, emp.contractEndDate);
                const isUrgent = daysLeft <= 15;
                return (
                  <div
                    key={emp.id}
                    className="flex items-center justify-between p-2.5 rounded-md border border-gray-100 bg-gray-50/50 hover:bg-gray-50 text-xs"
                  >
                    <div>
                      <Link
                        href={`/employees/${emp.id}`}
                        className="font-medium text-gray-900 hover:text-indigo-600"
                      >
                        {emp.fullName}
                      </Link>
                      <div className="text-[11px] text-gray-400">
                        {emp.employeeCode} • {emp.department?.name || 'No Dept'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-gray-600">
                        <DateText date={emp.contractEndDate} />
                      </div>
                      <span
                        className={`inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                          isUrgent
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {daysLeft} day(s) left
                      </span>
                    </div>
                  </div>
                );
              })}
              {(!upcoming?.contract || upcoming.contract.length === 0) && (
                <p className="text-xs text-gray-400 py-4 text-center">
                  No upcoming contract expirations in next 30 days
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
