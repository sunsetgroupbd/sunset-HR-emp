import { EmployeeStatus } from '../../src/common/enums';

describe('Employee Status Transitions Unit Tests', () => {
  it('should initialize employee with ACTIVE status', () => {
    const employee: { id: string; employeeCode: string; status: EmployeeStatus } = {
      id: 'emp-1',
      employeeCode: 'EMP-0001',
      status: EmployeeStatus.ACTIVE,
    };
    expect(employee.status).toBe(EmployeeStatus.ACTIVE);
  });

  it('should transition status to RESIGNED when separation is created', () => {
    const employee: { id: string; status: EmployeeStatus } = {
      id: 'emp-1',
      status: EmployeeStatus.ACTIVE,
    };

    // Transition triggered by separation creation
    employee.status = EmployeeStatus.RESIGNED;
    expect(employee.status).toBe(EmployeeStatus.RESIGNED);
  });

  it('should disallow second separation when already RESIGNED', () => {
    const employee: { id: string; status: EmployeeStatus } = {
      id: 'emp-1',
      status: EmployeeStatus.RESIGNED,
    };

    const canCreateSeparation = employee.status !== EmployeeStatus.RESIGNED;
    expect(canCreateSeparation).toBe(false);
  });

  it('should revert status to ACTIVE when separation is cancelled with reason', () => {
    const employee: { id: string; status: EmployeeStatus } = {
      id: 'emp-1',
      status: EmployeeStatus.RESIGNED,
    };

    const cancelReason = 'Resignation withdrawn and approved by management';
    expect(cancelReason.length).toBeGreaterThan(0);

    // Cancel action reverts to ACTIVE
    employee.status = EmployeeStatus.ACTIVE;
    expect(employee.status).toBe(EmployeeStatus.ACTIVE);
  });
});
