'use client';

import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { EmployeeForm } from '@/components/employees/employee-form';

export default function NewEmployeePage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Add New Employee"
        description="Register an employee into the HR system. Employee Code is automatically allocated."
      />
      <EmployeeForm />
    </div>
  );
}
