'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';
import { Department, Designation, Employee, EmploymentType } from '@/types/api';
import { useAuth } from '@/context/auth-context';

const employeeSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    phone: z.string().min(6, 'Valid phone number required'),
    email: z.string().email('Valid email address required'),
    nid: z.string().optional(),
    address: z.string().optional(),
    emergencyContactName: z.string().optional(),
    emergencyContactPhone: z.string().optional(),
    departmentId: z.string().uuid('Please select a department'),
    designationId: z.string().uuid('Please select a designation'),
    managerId: z.string().optional(),
    grade: z.string().optional(),
    employmentType: z.enum([
      'PERMANENT',
      'PROBATION',
      'CONTRACT',
      'PART_TIME',
      'INTERN',
    ]),
    recruitmentDate: z.string().min(10, 'Recruitment date required'),
    joiningDate: z.string().min(10, 'Joining date required'),
    probationEndDate: z.string().optional(),
    confirmationDate: z.string().optional(),
    contractEndDate: z.string().optional(),
    currentSalary: z.string().min(1, 'Salary is required').refine(
      (val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0,
      'Salary must be a positive number',
    ),
    bankName: z.string().optional(),
    bankAccountNo: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.joiningDate && data.recruitmentDate) {
        return new Date(data.joiningDate) >= new Date(data.recruitmentDate);
      }
      return true;
    },
    {
      message: 'Joining date cannot be before recruitment date',
      path: ['joiningDate'],
    },
  );

type EmployeeFormData = z.infer<typeof employeeSchema>;

interface EmployeeFormProps {
  initialData?: Employee;
  isEdit?: boolean;
}

export function EmployeeForm({ initialData, isEdit = false }: EmployeeFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isRestricted } = useAuth();

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => apiFetch('/departments'),
  });

  const { data: designations = [] } = useQuery<Designation[]>({
    queryKey: ['designations'],
    queryFn: () => apiFetch('/designations'),
  });

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      fullName: initialData?.fullName || '',
      phone: initialData?.phone || '',
      email: initialData?.email || '',
      nid: initialData?.nid || '',
      address: initialData?.address || '',
      emergencyContactName: initialData?.emergencyContactName || '',
      emergencyContactPhone: initialData?.emergencyContactPhone || '',
      departmentId: initialData?.departmentId || '',
      designationId: initialData?.designationId || '',
      managerId: initialData?.managerId || '',
      grade: initialData?.grade || '',
      employmentType: initialData?.employmentType || 'PERMANENT',
      recruitmentDate: initialData?.recruitmentDate?.slice(0, 10) || '',
      joiningDate: initialData?.joiningDate?.slice(0, 10) || '',
      probationEndDate: initialData?.probationEndDate?.slice(0, 10) || '',
      confirmationDate: initialData?.confirmationDate?.slice(0, 10) || '',
      contractEndDate: initialData?.contractEndDate?.slice(0, 10) || '',
      currentSalary: initialData?.currentSalary || '35000.00',
      bankName: initialData?.bankName || '',
      bankAccountNo: initialData?.bankAccountNo || '',
    },
  });

  const selectedDepartmentId = watch('departmentId');
  const filteredDesignations = designations.filter(
    (d) => !d.departmentId || d.departmentId === selectedDepartmentId,
  );

  const onSubmit = async (data: EmployeeFormData) => {
    try {
      // Clean empty strings to undefined
      const payload: Record<string, any> = { ...data };
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '') payload[k] = undefined;
      });

      if (isEdit && initialData) {
        await apiFetch(`/employees/${initialData.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        queryClient.invalidateQueries({ queryKey: ['employees'] });
        queryClient.invalidateQueries({ queryKey: ['employee', initialData.id] });
        router.push(`/employees/${initialData.id}`);
      } else {
        const created = await apiFetch<Employee>('/employees', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        queryClient.invalidateQueries({ queryKey: ['employees'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        router.push(`/employees/${created.id}`);
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.errors) {
        err.errors.forEach((e) => {
          if (e.field) {
            setError(e.field as any, { message: e.message });
          }
        });
      } else {
        alert(err.message || 'Failed to save employee');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 1. Basic Information */}
      <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
          Personal Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              {...register('fullName')}
              placeholder="e.g. Jane Doe"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Work Email *
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder="jane.doe@company.com"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Phone Number *
            </label>
            <input
              {...register('phone')}
              placeholder="+8801700000000"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
            )}
          </div>

          {!isRestricted && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                National ID (NID)
              </label>
              <input
                {...register('nid')}
                placeholder="10-17 digit NID number"
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              />
              {errors.nid && (
                <p className="mt-1 text-xs text-rose-600">{errors.nid.message}</p>
              )}
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Present Address
            </label>
            <input
              {...register('address')}
              placeholder="House, Road, Area, City"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Emergency Contact Name
            </label>
            <input
              {...register('emergencyContactName')}
              placeholder="Relative or guardian"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Emergency Contact Phone
            </label>
            <input
              {...register('emergencyContactPhone')}
              placeholder="+8801800000000"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>
        </div>
      </div>

      {/* 2. Job & Department Assignment */}
      <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
          Employment & Role
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Department *
            </label>
            <select
              {...register('departmentId')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            {errors.departmentId && (
              <p className="mt-1 text-xs text-rose-600">{errors.departmentId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Designation *
            </label>
            <select
              {...register('designationId')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            >
              <option value="">Select Designation</option>
              {filteredDesignations.map((desig) => (
                <option key={desig.id} value={desig.id}>
                  {desig.name}
                </option>
              ))}
            </select>
            {errors.designationId && (
              <p className="mt-1 text-xs text-rose-600">{errors.designationId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Employment Type *
            </label>
            <select
              {...register('employmentType')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            >
              <option value="PERMANENT">PERMANENT</option>
              <option value="PROBATION">PROBATION</option>
              <option value="CONTRACT">CONTRACT</option>
              <option value="PART_TIME">PART_TIME</option>
              <option value="INTERN">INTERN</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Grade / Band
            </label>
            <input
              {...register('grade')}
              placeholder="e.g. L3, M1"
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Recruitment Date *
            </label>
            <input
              type="date"
              {...register('recruitmentDate')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
            {errors.recruitmentDate && (
              <p className="mt-1 text-xs text-rose-600">{errors.recruitmentDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Joining Date *
            </label>
            <input
              type="date"
              {...register('joiningDate')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
            {errors.joiningDate && (
              <p className="mt-1 text-xs text-rose-600">{errors.joiningDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Probation End Date
            </label>
            <input
              type="date"
              {...register('probationEndDate')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Contract End Date
            </label>
            <input
              type="date"
              {...register('contractEndDate')}
              className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
            />
          </div>
        </div>
      </div>

      {/* 3. Compensation & Banking (Omitted for MANAGER / VIEWER) */}
      {!isRestricted && (
        <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-2">
            Compensation & Banking
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Current Salary (BDT) *
              </label>
              <input
                type="text"
                {...register('currentSalary')}
                placeholder="45000.00"
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white font-mono"
              />
              {errors.currentSalary && (
                <p className="mt-1 text-xs text-rose-600">{errors.currentSalary.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Bank Name
              </label>
              <input
                {...register('bankName')}
                placeholder="e.g. City Bank PLC"
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Bank Account Number
              </label>
              <input
                {...register('bankAccountNo')}
                placeholder="Account number"
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white font-mono"
              />
            </div>
          </div>
        </div>
      )}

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
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting
            ? 'Saving...'
            : isEdit
            ? 'Update Employee'
            : 'Create Employee'}
        </button>
      </div>
    </form>
  );
}
