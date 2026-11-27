'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Department, Designation, ReasonCategory } from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { Plus, Check, X } from 'lucide-react';

export default function AdminLookupsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'departments' | 'designations' | 'reasons'>('departments');

  // Input states
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [isVoluntary, setIsVoluntary] = useState(true);

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  const { data: designations = [] } = useQuery<Designation[]>({
    queryKey: ['designations'],
    queryFn: () => apiFetch('/designations'),
  });

  const { data: reasons = [] } = useQuery<ReasonCategory[]>({
    queryKey: ['reason-categories'],
    queryFn: () => apiFetch('/reason-categories'),
  });

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await apiFetch('/departments', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), isActive: true }),
      });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setName('');
    } catch (err: any) {
      alert(err.message || 'Error adding department');
    }
  };

  const handleAddDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await apiFetch('/designations', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          departmentId: departmentId || undefined,
          isActive: true,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['designations'] });
      setName('');
    } catch (err: any) {
      alert(err.message || 'Error adding designation');
    }
  };

  const handleAddReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await apiFetch('/reason-categories', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          isVoluntary,
          isActive: true,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['reason-categories'] });
      setName('');
    } catch (err: any) {
      alert(err.message || 'Error adding reason category');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Lookup Values Configuration"
        description="Maintain standardized master lists for departments, job designations, and resignation reason categories."
      />

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
          <button
            onClick={() => setTab('departments')}
            className={`py-2 px-1 text-xs font-semibold border-b-2 transition-colors ${
              tab === 'departments'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Departments ({departments.length})
          </button>
          <button
            onClick={() => setTab('designations')}
            className={`py-2 px-1 text-xs font-semibold border-b-2 transition-colors ${
              tab === 'designations'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Designations ({designations.length})
          </button>
          <button
            onClick={() => setTab('reasons')}
            className={`py-2 px-1 text-xs font-semibold border-b-2 transition-colors ${
              tab === 'reasons'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Reason Categories ({reasons.length})
          </button>
        </nav>
      </div>

      {/* TAB 1: DEPARTMENTS */}
      {tab === 'departments' && (
        <div className="space-y-4">
          <form onSubmit={handleAddDepartment} className="flex gap-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New department name..."
              className="flex-1 px-3 py-1.5 text-xs rounded border border-gray-300 bg-white"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Department
            </button>
          </form>

          <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Department Name</th>
                  <th className="py-2.5 px-4 text-right">Active Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {departments.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-4 font-medium text-gray-900">{d.name}</td>
                    <td className="py-2.5 px-4 text-right">
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DESIGNATIONS */}
      {tab === 'designations' && (
        <div className="space-y-4">
          <form onSubmit={handleAddDesignation} className="flex flex-col sm:flex-row gap-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New designation title..."
              className="flex-1 px-3 py-1.5 text-xs rounded border border-gray-300 bg-white"
            />
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded border border-gray-300 bg-white"
            >
              <option value="">Department (Optional)</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Designation
            </button>
          </form>

          <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Designation</th>
                  <th className="py-2.5 px-4">Department</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {designations.map((des) => (
                  <tr key={des.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-4 font-medium text-gray-900">{des.name}</td>
                    <td className="py-2.5 px-4 text-gray-600">
                      {des.department?.name || 'General / All'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: REASONS */}
      {tab === 'reasons' && (
        <div className="space-y-4">
          <form onSubmit={handleAddReason} className="flex flex-col sm:flex-row gap-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Reason category name..."
              className="flex-1 px-3 py-1.5 text-xs rounded border border-gray-300 bg-white"
            />
            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-700 bg-white border border-gray-300 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={isVoluntary}
                onChange={(e) => setIsVoluntary(e.target.checked)}
                className="text-indigo-600"
              />
              <span>Voluntary Reason</span>
            </label>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          </form>

          <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Reason Category</th>
                  <th className="py-2.5 px-4">Nature</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reasons.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-4 font-medium text-gray-900">{r.name}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                          r.isVoluntary
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.isVoluntary ? 'Voluntary' : 'Involuntary'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
