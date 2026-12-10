'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Department, Employee, Separation } from '@/types/api';
import { Download, FileSpreadsheet, Printer, Eye } from 'lucide-react';
import { PrintHeader } from '@/components/ui/print-header';
import { DateText } from '@/components/ui/date-text';
import { formatDurationDays } from '@/lib/utils';

export default function ReportsPage() {
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Employee Register Filters
  const [empDeptId, setEmpDeptId] = useState('');
  const [empStatus, setEmpStatus] = useState('');
  const [empPeriodMode, setEmpPeriodMode] = useState<'all' | 'year_month' | 'custom'>('all');
  const [empYear, setEmpYear] = useState<number>(currentYear);
  const [empMonth, setEmpMonth] = useState<number | ''>('');
  const [empFromDate, setEmpFromDate] = useState('');
  const [empToDate, setEmpToDate] = useState('');

  // Separations Report Filters
  const [sepDeptId, setSepDeptId] = useState('');
  const [sepType, setSepType] = useState('');
  const [sepPeriodMode, setSepPeriodMode] = useState<'all' | 'year_month' | 'custom'>('all');
  const [sepYear, setSepYear] = useState<number>(currentYear);
  const [sepMonth, setSepMonth] = useState<number | ''>('');
  const [sepFromDate, setSepFromDate] = useState('');
  const [sepToDate, setSepToDate] = useState('');

  // Headcount Report Filters
  const [headcountYear, setHeadcountYear] = useState(currentYear);
  const [headcountMonth, setHeadcountMonth] = useState<number | ''>('');

  const [activeReportTab, setActiveReportTab] = useState<'downloads' | 'employees' | 'separations' | 'headcount'>('downloads');

  const formatPeriodLabel = (
    mode: 'all' | 'year_month' | 'custom',
    year: number,
    month: number | '',
    fromDate: string,
    toDate: string,
  ) => {
    if (mode === 'year_month') {
      return month ? `${monthNames[month - 1]} ${year}` : `Year ${year}`;
    }
    if (mode === 'custom') {
      if (fromDate && toDate) return `${fromDate} to ${toDate}`;
      if (fromDate) return `From ${fromDate}`;
      if (toDate) return `Until ${toDate}`;
      return 'Custom Range';
    }
    return 'All Time';
  };

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  // Query for printable employee roster
  const { data: employeesData, isLoading: loadingEmployees } = useQuery<{ data: Employee[]; meta?: { total: number } }>({
    queryKey: ['report-employees', empDeptId, empStatus, empPeriodMode, empYear, empMonth, empFromDate, empToDate],
    queryFn: () => {
      const q = new URLSearchParams({
        pageSize: '10000',
        ...(empDeptId ? { departmentId: empDeptId } : {}),
        ...(empStatus ? { status: empStatus } : {}),
        ...(empPeriodMode === 'year_month'
          ? {
              joiningYear: String(empYear),
              ...(empMonth ? { joiningMonth: String(empMonth) } : {}),
            }
          : {}),
        ...(empPeriodMode === 'custom'
          ? {
              ...(empFromDate ? { fromDate: empFromDate } : {}),
              ...(empToDate ? { toDate: empToDate } : {}),
            }
          : {}),
      }).toString();
      return apiFetch(`/employees?${q}`);
    },
    enabled: activeReportTab === 'employees',
  });

  // Query for printable separations report
  const { data: separationsData, isLoading: loadingSeparations } = useQuery<{ data: Separation[]; meta?: { total: number } }>({
    queryKey: ['report-separations', sepDeptId, sepType, sepPeriodMode, sepYear, sepMonth, sepFromDate, sepToDate],
    queryFn: () => {
      const q = new URLSearchParams({
        pageSize: '10000',
        ...(sepDeptId ? { departmentId: sepDeptId } : {}),
        ...(sepType ? { separationType: sepType } : {}),
        ...(sepPeriodMode === 'year_month'
          ? {
              year: String(sepYear),
              ...(sepMonth ? { month: String(sepMonth) } : {}),
            }
          : {}),
        ...(sepPeriodMode === 'custom'
          ? {
              ...(sepFromDate ? { fromDate: sepFromDate } : {}),
              ...(sepToDate ? { toDate: sepToDate } : {}),
            }
          : {}),
      }).toString();
      return apiFetch(`/separations?${q}`);
    },
    enabled: activeReportTab === 'separations',
  });

  // Query for printable headcount summary
  const { data: headcountData = [] } = useQuery<
    { month: number; openingHeadcount: number; joined: number; resigned: number; closingHeadcount: number }[]
  >({
    queryKey: ['report-headcount', headcountYear],
    queryFn: () => apiFetch(`/dashboard/attrition-trend?year=${headcountYear}`),
    enabled: activeReportTab === 'headcount',
  });

  const downloadExport = (path: string, params: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4050'}${path}${query ? `?${query}` : ''}`;
    window.open(url, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Screen Page Header (Hidden when printing) */}
      <div className="no-print">
        <PageHeader
          title="Reports & Analytics"
          description="Generate official printable reports and download Excel spreadsheets."
          actions={
            activeReportTab !== 'downloads' ? (
              <button
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-gray-900 hover:bg-black text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF (B&W Ready)
              </button>
            ) : undefined
          }
        />

        {/* Tab navigation */}
        <div className="flex border-b border-gray-200 mt-4 gap-2 text-xs font-medium">
          <button
            onClick={() => setActiveReportTab('downloads')}
            className={`pb-2 px-3 border-b-2 transition-colors ${
              activeReportTab === 'downloads'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Excel Downloads
          </button>
          <button
            onClick={() => setActiveReportTab('employees')}
            className={`pb-2 px-3 border-b-2 transition-colors ${
              activeReportTab === 'employees'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Printable Employee Register
          </button>
          <button
            onClick={() => setActiveReportTab('separations')}
            className={`pb-2 px-3 border-b-2 transition-colors ${
              activeReportTab === 'separations'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Printable Separations Report
          </button>
          <button
            onClick={() => setActiveReportTab('headcount')}
            className={`pb-2 px-3 border-b-2 transition-colors ${
              activeReportTab === 'headcount'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Printable Headcount Report
          </button>
        </div>
      </div>

      {/* TAB 1: EXCEL DOWNLOADS */}
      {activeReportTab === 'downloads' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
          {/* 1. Employee Register Export */}
          <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Employees Full Register (.xlsx)
                </h3>
                <p className="text-xs text-gray-500">
                  Exports all employee details, contacts, joining dates, and employment status.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <div>
                <label className="block text-gray-600 mb-1">Filter by Department</label>
                <select
                  value={empDeptId}
                  onChange={(e) => setEmpDeptId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 mb-1">Filter by Status</label>
                <select
                  value={empStatus}
                  onChange={(e) => setEmpStatus(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Statuses (Active & Resigned)</option>
                  <option value="ACTIVE">ACTIVE Only</option>
                  <option value="RESIGNED">RESIGNED Only</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() =>
                    downloadExport('/exports/employees', {
                      ...(empDeptId && { departmentId: empDeptId }),
                      ...(empStatus && { status: empStatus }),
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Excel
                </button>
                <button
                  onClick={() => setActiveReportTab('employees')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View & Print
                </button>
              </div>
            </div>
          </div>

          {/* 2. Separations Register Export */}
          <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Separations & Resignations (.xlsx)
                </h3>
                <p className="text-xs text-gray-500">
                  Full exit records with computed notice periods, service lengths, and reason analytics.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <p className="text-gray-500 text-xs">
                Includes all exit types (Resignation, Termination, End of Contract) with voluntary flags, clearance status, and settlement records.
              </p>
              <div className="flex gap-2 pt-6">
                <button
                  onClick={() => downloadExport('/exports/separations', {})}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-gray-900 hover:bg-black text-white font-medium transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Excel
                </button>
                <button
                  onClick={() => setActiveReportTab('separations')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View & Print
                </button>
              </div>
            </div>
          </div>

          {/* 3. Monthly Headcount Export */}
          <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4 md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Headcount & Turnover by Month (.xlsx)
                </h3>
                <p className="text-xs text-gray-500">
                  Month-by-month opening, hiring, resignation, and closing headcount breakdown for a selected year.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-2 text-xs">
              <div className="w-48">
                <label className="block text-gray-600 mb-1">Select Year</label>
                <select
                  value={headcountYear}
                  onChange={(e) => setHeadcountYear(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex gap-2">
                <button
                  onClick={() =>
                    downloadExport('/exports/headcount-by-month', {
                      year: String(headcountYear),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Summary ({headcountYear})
                </button>
                <button
                  onClick={() => setActiveReportTab('headcount')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View & Print Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRINTABLE EMPLOYEE REGISTER */}
      {activeReportTab === 'employees' && (
        <div className="space-y-4">
          {/* Nine columns need the wider page: print this register in A4 landscape. */}
          <style>{'@media print { @page { size: A4 landscape; margin: 8mm 8mm 10mm 8mm; } }'}</style>
          <PrintHeader
            title="Official Employee Register"
            subtitle="Personnel Roster, Employment Classifications & Department Status"
            meta={[
              { label: 'Total Records', value: employeesData?.data?.length || 0 },
              { label: 'Department', value: empDeptId ? departments.find(d => d.id === empDeptId)?.name || 'Filtered' : 'All Departments' },
              { label: 'Status Filter', value: empStatus || 'All' },
              { label: 'Joined Period', value: formatPeriodLabel(empPeriodMode, empYear, empMonth, empFromDate, empToDate) },
            ]}
          />

          <div className="no-print bg-white border border-gray-200 rounded-md p-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-gray-600 mb-1 font-medium">Department</label>
                <select
                  value={empDeptId}
                  onChange={(e) => setEmpDeptId(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 mb-1 font-medium">Status</label>
                <select
                  value={empStatus}
                  onChange={(e) => setEmpStatus(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="RESIGNED">RESIGNED</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-600 mb-1 font-medium">Joined Date Filter</label>
                <select
                  value={empPeriodMode}
                  onChange={(e) => setEmpPeriodMode(e.target.value as 'all' | 'year_month' | 'custom')}
                  className="px-2.5 py-1.5 rounded border border-gray-300 bg-white font-medium"
                >
                  <option value="all">All Time</option>
                  <option value="year_month">Year / Month Wise</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>

              {empPeriodMode === 'year_month' && (
                <>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Year</label>
                    <select
                      value={empYear}
                      onChange={(e) => setEmpYear(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Month</label>
                    <select
                      value={empMonth}
                      onChange={(e) => setEmpMonth(e.target.value ? Number(e.target.value) : '')}
                      className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                    >
                      <option value="">All Months</option>
                      {monthNames.map((m, idx) => (
                        <option key={m} value={idx + 1}>{m}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {empPeriodMode === 'custom' && (
                <>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">From Date</label>
                    <input
                      type="date"
                      value={empFromDate}
                      onChange={(e) => setEmpFromDate(e.target.value)}
                      className="px-2.5 py-1 rounded border border-gray-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">To Date</label>
                    <input
                      type="date"
                      value={empToDate}
                      onChange={(e) => setEmpToDate(e.target.value)}
                      className="px-2.5 py-1 rounded border border-gray-300 bg-white"
                    />
                  </div>
                </>
              )}

              {(empDeptId || empStatus || empPeriodMode !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setEmpDeptId('');
                    setEmpStatus('');
                    setEmpPeriodMode('all');
                    setEmpMonth('');
                    setEmpFromDate('');
                    setEmpToDate('');
                  }}
                  className="px-2.5 py-1.5 rounded border border-gray-300 text-gray-600 hover:bg-gray-50"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex justify-between items-center bg-gray-100 p-2.5 rounded-md">
              <span className="text-gray-700 font-medium">
                {loadingEmployees
                  ? 'Loading employees...'
                  : `Showing ${employeesData?.data?.length || 0} employees. Click Print to preview or print in high-contrast black & white.`}
              </span>
              <button
                onClick={handlePrint}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-black text-white font-semibold"
              >
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>

          <div className="print-table-wrapper overflow-x-auto print:overflow-visible bg-white rounded-md border border-gray-200">
            <table className="print-table register-table w-full text-xs text-left">
              {/* Widths sum to 100% and are sized for A4 landscape: short fields
                  (SL, code, type, date, phone, status) never wrap; name,
                  department and designation wrap only between words. */}
              <colgroup>
                <col style={{ width: '4%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '19%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '21%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '9%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th className="py-2 px-3 text-center text-gray-500 print-nowrap">SL</th>
                  <th className="py-2 px-3 print-nowrap">Code</th>
                  <th className="py-2 px-3">Full Name</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Designation</th>
                  <th className="py-2 px-3 print-nowrap">Type</th>
                  <th className="py-2 px-3 print-nowrap">Joined</th>
                  <th className="py-2 px-3 print-nowrap">Phone</th>
                  <th className="py-2 px-3 print-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {employeesData?.data?.map((emp, index) => (
                  <tr key={emp.id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 text-center font-mono text-gray-500 font-medium print-nowrap">{index + 1}</td>
                    <td className="py-2 px-3 font-mono font-medium print-nowrap">{emp.employeeCode}</td>
                    <td className="py-2 px-3 font-semibold text-gray-900">{emp.fullName}</td>
                    <td className="py-2 px-3">{emp.department?.name || '—'}</td>
                    <td className="py-2 px-3">{emp.designation?.name || '—'}</td>
                    <td className="py-2 px-3 print-nowrap">{emp.employmentType}</td>
                    <td className="py-2 px-3 print-nowrap"><DateText date={emp.joiningDate} /></td>
                    <td className="py-2 px-3 text-gray-600 font-mono print-nowrap">{emp.phone}</td>
                    <td className="py-2 px-3 font-semibold print-nowrap">
                      <span className="status-badge">{emp.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PRINTABLE SEPARATIONS REPORT */}
      {activeReportTab === 'separations' && (
        <div className="space-y-4">
          <PrintHeader
            title="Separation & Resignation Register"
            subtitle="Historical Record of Employee Exits, Notice Calculations & Service Lengths"
            meta={[
              { label: 'Total Records', value: separationsData?.data?.length || 0 },
              { label: 'Department', value: sepDeptId ? departments.find(d => d.id === sepDeptId)?.name || 'Filtered' : 'All Departments' },
              { label: 'Exit Type', value: sepType || 'All Types' },
              { label: 'Period', value: formatPeriodLabel(sepPeriodMode, sepYear, sepMonth, sepFromDate, sepToDate) },
            ]}
          />

          <div className="no-print bg-white border border-gray-200 rounded-md p-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-gray-600 mb-1 font-medium">Department</label>
                <select
                  value={sepDeptId}
                  onChange={(e) => setSepDeptId(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 mb-1 font-medium">Exit Type</label>
                <select
                  value={sepType}
                  onChange={(e) => setSepType(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Types</option>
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
                <label className="block text-gray-600 mb-1 font-medium">Separation Date Filter</label>
                <select
                  value={sepPeriodMode}
                  onChange={(e) => setSepPeriodMode(e.target.value as 'all' | 'year_month' | 'custom')}
                  className="px-2.5 py-1.5 rounded border border-gray-300 bg-white font-medium"
                >
                  <option value="all">All Time</option>
                  <option value="year_month">Year / Month Wise</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>

              {sepPeriodMode === 'year_month' && (
                <>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Year</label>
                    <select
                      value={sepYear}
                      onChange={(e) => setSepYear(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Month</label>
                    <select
                      value={sepMonth}
                      onChange={(e) => setSepMonth(e.target.value ? Number(e.target.value) : '')}
                      className="px-2.5 py-1.5 rounded border border-gray-300 bg-white"
                    >
                      <option value="">All Months</option>
                      {monthNames.map((m, idx) => (
                        <option key={m} value={idx + 1}>{m}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {sepPeriodMode === 'custom' && (
                <>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">From Date</label>
                    <input
                      type="date"
                      value={sepFromDate}
                      onChange={(e) => setSepFromDate(e.target.value)}
                      className="px-2.5 py-1 rounded border border-gray-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">To Date</label>
                    <input
                      type="date"
                      value={sepToDate}
                      onChange={(e) => setSepToDate(e.target.value)}
                      className="px-2.5 py-1 rounded border border-gray-300 bg-white"
                    />
                  </div>
                </>
              )}

              {(sepDeptId || sepType || sepPeriodMode !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSepDeptId('');
                    setSepType('');
                    setSepPeriodMode('all');
                    setSepMonth('');
                    setSepFromDate('');
                    setSepToDate('');
                  }}
                  className="px-2.5 py-1.5 rounded border border-gray-300 text-gray-600 hover:bg-gray-50"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex justify-between items-center bg-gray-100 p-2.5 rounded-md">
              <span className="text-gray-700 font-medium">
                {loadingSeparations
                  ? 'Loading separations...'
                  : `Showing ${separationsData?.data?.length || 0} separations. Click Print to preview or print in high-contrast black & white.`}
              </span>
              <button
                onClick={handlePrint}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-black text-white font-semibold"
              >
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>

          <div className="print-table-wrapper overflow-x-auto print:overflow-visible bg-white rounded-md border border-gray-200">
            <table className="print-table w-full text-xs text-left">
              <colgroup>
                <col style={{ width: '4%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '14%' }} />
                <col style={{ width: '11%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '16%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th className="py-2 px-3 w-12 text-center text-gray-500">SL</th>
                  <th className="py-2 px-3">Emp Code</th>
                  <th className="py-2 px-3">Employee Name</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Exit Type</th>
                  <th className="py-2 px-3">Resign Date</th>
                  <th className="py-2 px-3">Last Working Date</th>
                  <th className="py-2 px-3 text-center">Notice Days</th>
                  <th className="py-2 px-3 text-center">Service (Days)</th>
                  <th className="py-2 px-3">Reason Category</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {separationsData?.data?.map((sep, index) => (
                  <tr key={sep.id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 text-center font-mono text-gray-500 font-medium">{index + 1}</td>
                    <td className="py-2 px-3 font-mono font-medium">{sep.employee?.employeeCode}</td>
                    <td className="py-2 px-3 font-semibold text-gray-900">{sep.employee?.fullName}</td>
                    <td className="py-2 px-3">{sep.employee?.department?.name || '—'}</td>
                    <td className="py-2 px-3">{sep.separationType}</td>
                    <td className="py-2 px-3">
                      {sep.serviceDays < 0 ? <span className="text-gray-400 italic">Not Recorded</span> : <DateText date={sep.resignationDate} />}
                    </td>
                    <td className="py-2 px-3">
                      {sep.serviceDays < 0 ? <span className="text-gray-400 italic">Not Recorded</span> : <DateText date={sep.lastWorkingDate} />}
                    </td>
                    <td className="py-2 px-3 text-center font-mono">
                      {sep.noticeDays < 0 ? '—' : `${sep.noticeDays}d`}
                    </td>
                    <td className="py-2 px-3 text-center font-mono">
                      {sep.serviceDays < 0 ? (
                        '—'
                      ) : (
                        <div>
                          <div>{sep.serviceDays}d</div>
                          <div className="text-[10px] text-gray-500 font-sans font-normal">
                            {formatDurationDays(sep.serviceDays)}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3">{sep.reasonCategory?.name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PRINTABLE HEADCOUNT & TURNOVER REPORT */}
      {activeReportTab === 'headcount' && (
        <div className="space-y-4">
          <PrintHeader
            title={`Annual Headcount & Turnover Summary (${headcountYear})`}
            subtitle="Monthly Opening, Recruitment, Attrition & Closing Headcounts"
            meta={[
              { label: 'Fiscal Year', value: headcountYear },
              { label: 'Month', value: headcountMonth ? monthNames[headcountMonth - 1] : 'All Months' },
              { label: 'Scope', value: 'Organization-wide' },
            ]}
          />

          <div className="flex flex-wrap justify-between items-center gap-3 no-print bg-gray-100 p-3 rounded-md text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-gray-700 font-medium">Year:</span>
                <select
                  value={headcountYear}
                  onChange={(e) => setHeadcountYear(Number(e.target.value))}
                  className="px-2 py-1 rounded border border-gray-300 bg-white"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-700 font-medium">Month:</span>
                <select
                  value={headcountMonth}
                  onChange={(e) => setHeadcountMonth(e.target.value ? Number(e.target.value) : '')}
                  className="px-2 py-1 rounded border border-gray-300 bg-white"
                >
                  <option value="">All Months</option>
                  {monthNames.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-black text-white font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>

          <div className="print-table-wrapper overflow-x-auto print:overflow-visible bg-white rounded-md border border-gray-200">
            <table className="print-table w-full text-xs text-left">
              <colgroup>
                <col style={{ width: '24%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '16%' }} />
                <col style={{ width: '15%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th className="py-2 px-3">Month</th>
                  <th className="py-2 px-3 text-right">Opening Headcount</th>
                  <th className="py-2 px-3 text-right">New Hires</th>
                  <th className="py-2 px-3 text-right">Resignations</th>
                  <th className="py-2 px-3 text-right">Closing Headcount</th>
                  <th className="py-2 px-3 text-right">Net Growth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {headcountData
                  .filter((item) => !headcountMonth || item.month === headcountMonth)
                  .map((item) => {
                  const monthName = monthNames[item.month - 1] || `Month ${item.month}`;
                  const netChange = item.joined - item.resigned;
                  return (
                    <tr key={item.month} className="hover:bg-gray-50">
                      <td className="py-2 px-3 font-semibold text-gray-900">{monthName} {headcountYear}</td>
                      <td className="py-2 px-3 text-right font-mono">{item.openingHeadcount}</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-700 font-medium">+{item.joined}</td>
                      <td className="py-2 px-3 text-right font-mono text-rose-700 font-medium">-{item.resigned}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-gray-900">{item.closingHeadcount}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold">
                        {netChange >= 0 ? `+${netChange}` : `${netChange}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
