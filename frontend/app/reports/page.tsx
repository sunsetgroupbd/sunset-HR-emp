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
  const [empDeptId, setEmpDeptId] = useState('');
  const [empStatus, setEmpStatus] = useState('');
  const [headcountYear, setHeadcountYear] = useState(currentYear);
  const [activeReportTab, setActiveReportTab] = useState<'downloads' | 'employees' | 'separations' | 'headcount'>('downloads');

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  // Query for printable employee roster
  const { data: employeesData } = useQuery<{ data: Employee[]; meta?: { total: number } }>({
    queryKey: ['report-employees', empDeptId, empStatus],
    queryFn: () => {
      const q = new URLSearchParams({
        pageSize: '10000',
        ...(empDeptId ? { departmentId: empDeptId } : {}),
        ...(empStatus ? { status: empStatus } : {}),
      }).toString();
      return apiFetch(`/employees?${q}`);
    },
    enabled: activeReportTab === 'employees',
  });

  // Query for printable separations report
  const { data: separationsData } = useQuery<{ data: Separation[]; meta?: { total: number } }>({
    queryKey: ['report-separations'],
    queryFn: () => apiFetch('/separations?pageSize=10000'),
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
          <PrintHeader
            title="Official Employee Register"
            subtitle="Personnel Roster, Employment Classifications & Department Status"
            meta={[
              { label: 'Total Records', value: employeesData?.data?.length || 0 },
              { label: 'Department', value: empDeptId ? departments.find(d => d.id === empDeptId)?.name || 'Filtered' : 'All Departments' },
              { label: 'Status Filter', value: empStatus || 'All' },
            ]}
          />

          <div className="flex justify-between items-center no-print bg-gray-100 p-3 rounded-md text-xs">
            <span className="text-gray-700 font-medium">
              Showing all {employeesData?.data?.length || 0} employees. Click Print to preview or print in high-contrast black & white.
            </span>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-black text-white font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>

          <div className="overflow-x-auto bg-white rounded-md border border-gray-200">
            <table className="w-full text-xs text-left">
              <thead>
                <tr>
                  <th className="py-2 px-3 w-12 text-center text-gray-500">SL</th>
                  <th className="py-2 px-3">Code</th>
                  <th className="py-2 px-3">Full Name</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Designation</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Joined Date</th>
                  <th className="py-2 px-3">Phone</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {employeesData?.data?.map((emp, index) => (
                  <tr key={emp.id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 text-center font-mono text-gray-500 font-medium">{index + 1}</td>
                    <td className="py-2 px-3 font-mono font-medium">{emp.employeeCode}</td>
                    <td className="py-2 px-3 font-semibold text-gray-900">{emp.fullName}</td>
                    <td className="py-2 px-3">{emp.department?.name || '—'}</td>
                    <td className="py-2 px-3">{emp.designation?.name || '—'}</td>
                    <td className="py-2 px-3">{emp.employmentType}</td>
                    <td className="py-2 px-3"><DateText date={emp.joiningDate} /></td>
                    <td className="py-2 px-3 text-gray-600">{emp.phone}</td>
                    <td className="py-2 px-3 font-semibold">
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
              { label: 'Classification', value: 'Exits & Attrition' },
            ]}
          />

          <div className="flex justify-between items-center no-print bg-gray-100 p-3 rounded-md text-xs">
            <span className="text-gray-700 font-medium">
              Showing all {separationsData?.data?.length || 0} separations. Click Print to preview or print in high-contrast black & white.
            </span>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-black text-white font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>

          <div className="overflow-x-auto bg-white rounded-md border border-gray-200">
            <table className="w-full text-xs text-left">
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
              { label: 'Scope', value: 'Organization-wide' },
            ]}
          />

          <div className="flex justify-between items-center no-print bg-gray-100 p-3 rounded-md text-xs">
            <div className="flex items-center gap-2">
              <span className="text-gray-700 font-medium">Select Year:</span>
              <select
                value={headcountYear}
                onChange={(e) => setHeadcountYear(Number(e.target.value))}
                className="px-2 py-1 rounded border border-gray-300 bg-white"
              >
                {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-black text-white font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>

          <div className="overflow-x-auto bg-white rounded-md border border-gray-200">
            <table className="w-full text-xs text-left">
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
                {headcountData.map((item) => {
                  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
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
