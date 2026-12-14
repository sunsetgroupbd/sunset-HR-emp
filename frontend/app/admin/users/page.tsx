'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { User, Department, Role } from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { DateText } from '@/components/ui/date-text';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAuth } from '@/context/auth-context';
import { Plus, Shield, KeyRound, Edit, Trash2 } from 'lucide-react';

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('HR');
  const [departmentId, setDepartmentId] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: () => apiFetch('/users'),
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          role,
          departmentId: departmentId || undefined,
          password: password || undefined,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsCreateModalOpen(false);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Could not add the user');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setError(null);

    try {
      await apiFetch(`/users/${selectedUser.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      alert('Password changed successfully');
      setIsResetModalOpen(false);
      setNewPassword('');
    } catch (err: any) {
      setError(err.message || 'Could not change the password');
    }
  };

  const toggleUserActive = async (user: User) => {
    try {
      await apiFetch(`/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err: any) {
      alert(err.message || 'Could not update the user');
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await apiFetch(`/users/${userToDelete.id}`, {
        method: 'DELETE',
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setUserToDelete(null);
    } catch (err: any) {
      alert(err.message || 'Could not delete the user');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Accounts"
        description="Add users, choose what they can do and manage their access (Admin only)."
        actions={
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add User
          </button>
        }
      />

      {/* Users Table */}
      <div className="bg-white rounded-md border border-gray-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
            <tr>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50/75">
                <td className="py-3 px-4 font-semibold text-gray-900">{u.name}</td>
                <td className="py-3 px-4 text-gray-600">{u.email}</td>
                <td className="py-3 px-4">
                  <StatusBadge status={u.role} />
                </td>
                <td className="py-3 px-4 text-gray-600">
                  {departments.find((d) => d.id === u.departmentId)?.name || 'All / None'}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                      u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    onClick={() => {
                      setSelectedUser(u);
                      setIsResetModalOpen(true);
                    }}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    Reset Password
                  </button>
                  <button
                    onClick={() => toggleUserActive(u)}
                    className="text-xs font-medium text-gray-500 hover:text-gray-900"
                  >
                    {u.isActive ? 'Disable' : 'Enable'}
                  </button>
                  {currentUser?.id !== u.id && (
                    <button
                      onClick={() => setUserToDelete(u)}
                      title="Delete User"
                      className="text-xs font-medium text-rose-600 hover:text-rose-800 ml-1"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL: Create User */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/40 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-md border border-gray-200 shadow-sm p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <h3 className="text-base font-semibold text-gray-900">Add New User</h3>
            {error && (
              <div className="mt-3 p-2.5 rounded bg-rose-50 text-xs text-rose-700 border border-rose-200">
                {error}
              </div>
            )}
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John HR"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@sunsethr.com"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">Access Level *</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full px-3 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="ADMIN">Admin (full access)</option>
                  <option value="HR">HR (manage employees)</option>
                  <option value="MANAGER">Manager (own department only)</option>
                  <option value="VIEWER">Viewer (view only)</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Department (needed for Manager)
                </label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full px-3 py-1.5 rounded border border-gray-300 bg-white"
                >
                  <option value="">None</option>
                  {departments.filter((d) => d.isActive !== false).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  First Password (at least 10 characters)
                </label>
                <input
                  type="password"
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Welcome1234!"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 bg-white"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 rounded border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  Add User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Reset Password */}
      {isResetModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/40 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-md border border-gray-200 shadow-sm p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <h3 className="text-base font-semibold text-gray-900">
              Set a new password for {selectedUser.name}
            </h3>
            {error && (
              <div className="mt-3 p-2.5 rounded bg-rose-50 text-xs text-rose-700 border border-rose-200">
                {error}
              </div>
            )}
            <form onSubmit={handleResetPassword} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  New Password (at least 10 characters) *
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="NewSecretPassword123!"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 bg-white"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="px-3 py-1.5 rounded border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm User Deletion Dialog */}
      <ConfirmDialog
        isOpen={Boolean(userToDelete)}
        title="Delete user account"
        description={`Delete the account for ${userToDelete?.name} (${userToDelete?.email})? They will be signed out right away and this cannot be undone.`}
        confirmLabel="Yes, Delete User"
        isDestructive
        onConfirm={handleDeleteUser}
        onCancel={() => setUserToDelete(null)}
      />
    </div>
  );
}
