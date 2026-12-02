'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import {
  DashboardMonthly,
  DashboardDepartment,
  DashboardReason,
  DashboardTenure,
} from '@/types/api';

interface DashboardChartsProps {
  monthlyData?: DashboardMonthly[];
  departmentData?: DashboardDepartment[];
  reasonData?: DashboardReason[];
  tenureData?: DashboardTenure[];
  isAllYears?: boolean;
}

export function DashboardCharts({
  monthlyData = [],
  departmentData = [],
  reasonData = [],
  tenureData = [],
  isAllYears = false,
}: DashboardChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Monthly Turnover Chart */}
      <div className="bg-white rounded-md border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          {isAllYears ? 'Yearly Recruitment vs Separations' : 'Monthly Recruitment vs Separations'}
        </h3>
        <div className="h-64 w-full">
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="hired" name="Hired" fill="#4f46e5" radius={[2, 2, 0, 0]} />
                <Bar dataKey="resigned" name="Resigned" fill="#94a3b8" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-gray-400">
              No monthly data available
            </div>
          )}
        </div>
      </div>

      {/* Headcount by Department */}
      <div className="bg-white rounded-md border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          Department Headcount & Attrition
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Active</th>
                <th className="py-2.5 px-3">Hired</th>
                <th className="py-2.5 px-3">Resigned</th>
                <th className="py-2.5 px-3">Attrition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {departmentData.map((d) => (
                <tr key={d.departmentId} className="hover:bg-gray-50">
                  <td className="py-2.5 px-3 font-medium text-gray-900">{d.name}</td>
                  <td className="py-2.5 px-3 text-gray-700">{d.headcount}</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-medium">{d.hired}</td>
                  <td className="py-2.5 px-3 text-gray-600">{d.resigned}</td>
                  <td className="py-2.5 px-3 font-semibold text-gray-900">{d.attritionRate}</td>
                </tr>
              ))}
              {departmentData.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    No department data
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Separations by Reason Category (Voluntary vs Involuntary) */}
      <div className="bg-white rounded-md border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          Resignation Reasons (Voluntary vs Involuntary)
        </h3>
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {reasonData.map((r) => (
            <div
              key={r.reasonCategoryId}
              className="flex items-center justify-between text-xs py-1.5 border-b border-gray-50 last:border-0"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    r.isVoluntary ? 'bg-indigo-600' : 'bg-rose-500'
                  }`}
                />
                <span className="font-medium text-gray-800">{r.name}</span>
                <span className="text-[10px] text-gray-400">
                  ({r.isVoluntary ? 'Voluntary' : 'Involuntary'})
                </span>
              </div>
              <span className="font-semibold text-gray-900 px-2 py-0.5 rounded bg-gray-50 border border-gray-100">
                {r.count}
              </span>
            </div>
          ))}
          {reasonData.length === 0 && (
            <div className="py-8 text-center text-xs text-gray-400">
              No resignation reasons logged
            </div>
          )}
        </div>
      </div>

      {/* Tenure Buckets */}
      <div className="bg-white rounded-md border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          Active Employee Tenure Distribution
        </h3>
        <div className="h-64 w-full">
          {tenureData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tenureData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Employees" fill="#4f46e5" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-gray-400">
              No tenure data
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
