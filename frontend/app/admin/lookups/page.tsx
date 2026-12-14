'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Department, Designation, ReasonCategory } from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Trash2, Eye, EyeOff, Info } from 'lucide-react';

type TabKey = 'departments' | 'designations' | 'reasons';

interface DeleteTarget {
  kind: TabKey;
  id: string;
  name: string;
}

const pathFor = (kind: TabKey) =>
  kind === 'departments'
    ? '/departments'
    : kind === 'designations'
      ? '/designations'
      : '/reason-categories';

const queryKeyFor = (kind: TabKey) =>
  kind === 'departments'
    ? ['departments']
    : kind === 'designations'
      ? ['designations']
      : ['reason-categories'];

export default function AdminLookupsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>('departments');

  // Add form state
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [isVoluntary, setIsVoluntary] = useState(true);
  const [isAdding, setIsAdding] = useState(false);

  // Row action state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

  const activeDepartments = departments.filter((d) => d.isActive);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || isAdding) return;

    setIsAdding(true);
    setError(null);
    setNotice(null);

    try {
      if (tab === 'departments') {
        await apiFetch('/departments', {
          method: 'POST',
          body: JSON.stringify({ name: cleanName, isActive: true }),
        });
      } else if (tab === 'designations') {
        await apiFetch('/designations', {
          method: 'POST',
          body: JSON.stringify({
            name: cleanName,
            departmentId: departmentId || undefined,
            isActive: true,
          }),
        });
      } else {
        await apiFetch('/reason-categories', {
          method: 'POST',
          body: JSON.stringify({ name: cleanName, isVoluntary, isActive: true }),
        });
      }

      await queryClient.invalidateQueries({ queryKey: queryKeyFor(tab) });
      setNotice(`"${cleanName}" was added.`);
      setName('');
      setDepartmentId('');
    } catch (err: any) {
      setError(err?.message || 'Could not add this item. Please try again.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleActive = async (kind: TabKey, id: string, active: boolean) => {
    setBusyId(id);
    setError(null);
    setNotice(null);

    try {
      await apiFetch(`${pathFor(kind)}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !active }),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeyFor(kind) });
      setNotice(active ? 'Hidden from forms.' : 'Shown in forms again.');
    } catch (err: any) {
      setError(err?.message || 'Could not change this item. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;

    setBusyId(target.id);
    setError(null);
    setNotice(null);

    try {
      await apiFetch(`${pathFor(target.kind)}/${target.id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: queryKeyFor(target.kind) });
      setNotice(`"${target.name}" was deleted.`);
    } catch (err: any) {
      setError(err?.message || 'Could not delete this item.');
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  const statusPill = (active: boolean) => (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
        active
          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
          : 'text-gray-500 bg-gray-100 border-gray-200'
      }`}
    >
      {active ? 'Shown' : 'Hidden'}
    </span>
  );

  const rowActions = (kind: TabKey, id: string, label: string, active: boolean) => (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => handleToggleActive(kind, id, active)}
        disabled={busyId === id}
        title={active ? `Hide ${label}` : `Show ${label}`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-gray-300 bg-white text-[11px] font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        {active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
        {active ? 'Hide' : 'Show'}
      </button>
      <button
        type="button"
        onClick={() => setDeleteTarget({ kind, id, name: label })}
        disabled={busyId === id}
        title={`Delete ${label}`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rose-200 bg-white text-[11px] font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
      >
        <Trash2 className="w-3 h-3" />
        Delete
      </button>
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Manage Lists"
        description="Add, hide or remove the choices used in employee and exit forms."
      />

      {/* Messages */}
      {error && (
        <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex flex-wrap gap-x-6 gap-y-1">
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
            Job Titles ({designations.length})
          </button>
          <button
            onClick={() => setTab('reasons')}
            className={`py-2 px-1 text-xs font-semibold border-b-2 transition-colors ${
              tab === 'reasons'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Exit Reasons ({reasons.length})
          </button>
        </nav>
      </div>

      {/* Add form */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-md border border-gray-200 p-4 space-y-3"
      >
        <label className="block text-xs font-semibold text-gray-900">
          {tab === 'departments'
            ? 'Add a new department'
            : tab === 'designations'
              ? 'Add a new job title'
              : 'Add a new exit reason'}
        </label>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              tab === 'departments'
                ? 'e.g. Accounts'
                : tab === 'designations'
                  ? 'e.g. Senior Officer'
                  : 'e.g. Better salary elsewhere'
            }
            className="flex-1 px-3 py-2 text-xs rounded border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />

          {tab === 'designations' && (
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="px-3 py-2 text-xs rounded border border-gray-300 bg-white"
            >
              <option value="">Department (optional)</option>
              {activeDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}

          {tab === 'reasons' && (
            <select
              value={isVoluntary ? 'yes' : 'no'}
              onChange={(e) => setIsVoluntary(e.target.value === 'yes')}
              className="px-3 py-2 text-xs rounded border border-gray-300 bg-white"
            >
              <option value="yes">Employee chose to leave</option>
              <option value="no">Company asked them to leave</option>
            </select>
          )}

          <button
            type="submit"
            disabled={!name.trim() || isAdding}
            className="px-4 h-11 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {isAdding
              ? 'Adding...'
              : tab === 'departments'
                ? 'Add Department'
                : tab === 'designations'
                  ? 'Add Job Title'
                  : 'Add Exit Reason'}
          </button>
        </div>

        <p className="flex items-start gap-1.5 text-[11px] text-gray-500">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          If an item is already used by an employee or a record, delete will keep it safe and ask you
          to hide it instead.
        </p>
      </form>

      {/* Lists */}
      {tab === 'departments' && (
        <div className="bg-white rounded-md border border-gray-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="py-2.5 px-4">Department</th>
                <th className="py-2.5 px-4">Shown in forms</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="py-2.5 px-4 font-medium text-gray-900">{d.name}</td>
                  <td className="py-2.5 px-4">{statusPill(d.isActive)}</td>
                  <td className="py-2.5 px-4 text-right">
                    {rowActions('departments', d.id, d.name, d.isActive)}
                  </td>
                </tr>
              ))}
              {departments.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-gray-400">
                    No departments yet. Add the first one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'designations' && (
        <div className="bg-white rounded-md border border-gray-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="py-2.5 px-4">Job Title</th>
                <th className="py-2.5 px-4">Department</th>
                <th className="py-2.5 px-4">Shown in forms</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {designations.map((des) => (
                <tr key={des.id} className="hover:bg-gray-50">
                  <td className="py-2.5 px-4 font-medium text-gray-900">{des.name}</td>
                  <td className="py-2.5 px-4 text-gray-600">
                    {des.department?.name || 'Any department'}
                  </td>
                  <td className="py-2.5 px-4">{statusPill(des.isActive)}</td>
                  <td className="py-2.5 px-4 text-right">
                    {rowActions('designations', des.id, des.name, des.isActive)}
                  </td>
                </tr>
              ))}
              {designations.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    No job titles yet. Add the first one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reasons' && (
        <div className="bg-white rounded-md border border-gray-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="py-2.5 px-4">Exit Reason</th>
                <th className="py-2.5 px-4">Who decided</th>
                <th className="py-2.5 px-4">Shown in forms</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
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
                      {r.isVoluntary ? 'Employee’s choice' : 'Company decision'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">{statusPill(r.isActive)}</td>
                  <td className="py-2.5 px-4 text-right">
                    {rowActions('reasons', r.id, r.name, r.isActive)}
                  </td>
                </tr>
              ))}
              {reasons.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    No exit reasons yet. Add the first one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete this item?"
        description={`“${deleteTarget?.name ?? ''}” will be removed from the list for good. If it is already used by an employee or a record, it will be kept and you will be asked to hide it instead.`}
        confirmLabel="Yes, Delete"
        cancelLabel="Keep It"
        isDestructive
        isLoading={busyId === deleteTarget?.id}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
