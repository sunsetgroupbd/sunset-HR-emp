'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Employee } from '@/types/api';
import { PageHeader } from '@/components/ui/page-header';
import { EmployeeForm } from '@/components/employees/employee-form';

export default function EditEmployeePage() {
  const params = useParams();
  const id = params.id as string;

  const { data: employee, isLoading } = useQuery<Employee>({
    queryKey: ['employee', id],
    queryFn: () => apiFetch(`/employees/${id}`),
  });

  if (isLoading) {
    return (
      <div className="p-8 text-center text-xs text-gray-500">
        Loading employee record...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="p-8 text-center text-xs text-rose-600">
        Employee record not found
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title={`Edit Employee: ${employee.fullName} (${employee.employeeCode})`}
        description="Modify employee personal, job, or banking information."
      />
      <EmployeeForm initialData={employee} isEdit={true} />
    </div>
  );
}
